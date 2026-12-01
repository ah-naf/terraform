import { useSyncExternalStore } from 'react'

// Hash routing: "" = notes map, "quiz", "cards", "s-1a" / "ref-x" (article), "op-1" / "o-1" (scroll targets).
const EVT = 'tf-route'
const subscribe = (f: () => void) => {
  addEventListener('hashchange', f); addEventListener(EVT, f)
  return () => { removeEventListener('hashchange', f); removeEventListener(EVT, f) }
}
const get = () => location.hash.slice(1)
export const useHash = () => useSyncExternalStore(subscribe, get)

const base = () => location.pathname + location.search
/** go to the notes map (adds a history entry, like a link) */
export function goMap() { history.pushState(null, '', base()); dispatchEvent(new Event(EVT)) }
/** switch top-level view without adding a history entry */
export function replaceHash(h: string) { history.replaceState(null, '', h ? '#' + h : base()); dispatchEvent(new Event(EVT)) }
export function goTo(h: string) { location.hash = h }
