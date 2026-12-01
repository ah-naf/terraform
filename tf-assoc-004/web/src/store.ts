// Progress store. Every value carries its own timestamp so two browsers can
// merge per item (newest wins) instead of one overwriting the whole record.
import { useMemo, useSyncExternalStore } from 'react'

export type Item = { v: unknown; t: number } // v === null is a tombstone (deleted)
export type Items = Record<string, Item>
export type Conf = 'r' | 'a' | 'g'

const KEY = 'tf004.v2'
const OLD_KEY = 'tf004.v1'

/** convert the v1 whole-record format (studied/conf/known/qres/mode/theme) */
export function fromLegacy(o: Record<string, any>, at: number): Items { // eslint-disable-line @typescript-eslint/no-explicit-any
  const out: Items = {}
  for (const kind of ['studied', 'conf', 'known', 'qres'] as const) {
    for (const [id, v] of Object.entries(o[kind] || {})) out[`${kind}:${id}`] = { v: kind === 'conf' ? v : kind === 'qres' ? Number(v) : true, t: at }
  }
  if (o.mode) out['pref:mode'] = { v: o.mode, t: at }
  if (o.theme) out['pref:theme'] = { v: o.theme, t: at }
  return out
}

function load(): Items {
  try {
    const cur = localStorage.getItem(KEY)
    if (cur) return JSON.parse(cur)
    const old = localStorage.getItem(OLD_KEY)
    if (old) { const o = JSON.parse(old); return fromLegacy(o, o.at || Date.now()) }
  } catch { /* storage blocked or corrupt: start empty */ }
  return {}
}

let items: Items = load()
const subs = new Set<() => void>()
const localSubs = new Set<() => void>()

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* ignore */ }
}
function emit() { subs.forEach(f => f()) }

export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const getItems = () => items
/** called after every local edit (cloud sync hooks in here) */
export const onLocalChange = (f: () => void) => { localSubs.add(f); return () => { localSubs.delete(f) } }

export function mergeItems(a: Items, b: Items): Items {
  const out: Items = { ...a }
  for (const [k, it] of Object.entries(b)) if (!out[k] || it.t > out[k].t) out[k] = it
  return out
}

/** write several keys at once; value undefined deletes */
export function setMany(entries: Record<string, unknown>) {
  const t = Date.now()
  const next = { ...items }
  for (const [k, v] of Object.entries(entries)) next[k] = { v: v === undefined ? null : v, t }
  items = next
  persist(); emit(); localSubs.forEach(f => f())
}
export const setVal = (key: string, v: unknown) => setMany({ [key]: v })

/** merge remote items in. Returns true when local has data the remote lacks or has newer. */
export function mergeRemote(remote: Items): boolean {
  const merged = mergeItems(items, remote)
  let changed = false
  for (const k of Object.keys(merged)) if (merged[k] !== items[k]) { changed = true; break }
  if (changed) { items = merged; persist(); emit() }
  return Object.keys(items).some(k => !remote[k] || items[k].t > remote[k].t)
}

export interface Progress {
  studied: (id: string) => boolean
  conf: (id: string) => Conf | undefined
  known: (id: string) => boolean
  qres: (id: string) => number | undefined
  mode: 'focus' | 'all'
  theme: '' | 'light' | 'dark'
}

const val = (it: Items, k: string) => it[k]?.v ?? undefined

export function useProgress(): Progress {
  const it = useSyncExternalStore(subscribe, getItems)
  return useMemo<Progress>(() => ({
    studied: id => val(it, 'studied:' + id) === true,
    conf: id => val(it, 'conf:' + id) as Conf | undefined,
    known: id => val(it, 'known:' + id) === true,
    qres: id => val(it, 'qres:' + id) as number | undefined,
    mode: val(it, 'pref:mode') === 'all' ? 'all' : 'focus',
    theme: (val(it, 'pref:theme') as Progress['theme']) || '',
  }), [it])
}

export const setStudied = (id: string, on: boolean) => setVal('studied:' + id, on ? true : undefined)
export const setConf = (id: string, c: Conf | undefined) => setVal('conf:' + id, c)
export const setKnown = (id: string, on: boolean) => setVal('known:' + id, on ? true : undefined)
export const setQres = (id: string, ok: boolean) => setVal('qres:' + id, ok ? 1 : 0)
export const setMode = (m: 'focus' | 'all') => setVal('pref:mode', m)
export const setTheme = (t: 'light' | 'dark') => setVal('pref:theme', t)

export function resetProgress() {
  const e: Record<string, undefined> = {}
  for (const k of Object.keys(items)) if (/^(studied|conf|known):/.test(k) && items[k].v !== null) e[k] = undefined
  setMany(e)
}
