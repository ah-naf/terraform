// Assembles the content/*.json files into typed data (port of build.py).

export interface Question {
  id: string; sub: string; obj: number
  type: 'single' | 'multi' | 'tf'
  q: string; options: string[]; answer: number[]; explain: string
  /** scenario-style question (content/scenario/*.json) */
  scenario?: boolean
  /** shown first when a quiz starts (content/priority/*.json) */
  priority?: boolean
}
export interface Card { id: string; sub: string; obj: number; front: string; back: string }
export interface Breakdown {
  title: string; block?: number; code?: string; lang?: string
  items: { part: string; does: string }[]
}
export interface OptionTable { title: string; headers: string[]; rows: string[][] }
export interface Ext {
  breakdowns?: Breakdown[]; options?: OptionTable[]; gaps?: string
  diagrams?: { index: number; legend?: string; steps?: string[] }[]
}
export interface Sub {
  id: string; obj: number; title: string; isNew: boolean
  docs: { title: string; url: string }[]
  concept: string
  terms: { term: string; def: string }[]
  syntax: string
  commands: { cmd: string; desc: string }[]
  tips: string[]
  tables: { caption: string; headers: string[]; rows: string[][] }[]
  diagrams: { caption: string; svg: string }[]
  gaps: string
  questions: Question[]
  cards: Card[]
  ext: Ext
  text: string
}
export interface RefSection { id: string; title: string; html: string; text: string }
export interface Objective { n: number; title: string; subs: Sub[] }

/* eslint-disable @typescript-eslint/no-explicit-any */
const objFiles = import.meta.glob('../../content/0[1-8]-*.json', { eager: true, import: 'default' }) as Record<string, any>
const extFiles = import.meta.glob('../../content/ext/*.json', { eager: true, import: 'default' }) as Record<string, any>
const scenFiles = import.meta.glob('../../content/scenario/*.json', { eager: true, import: 'default' }) as Record<string, any>
const prioFile = import.meta.glob('../../content/priority/*.json', { eager: true, import: 'default' }) as Record<string, any>
const refFile = import.meta.glob('../../content/09-reference.json', { eager: true, import: 'default' }) as Record<string, any>

const plain = (html: string) => new DOMParser().parseFromString(html, 'text/html').body.textContent || ''

let svgN = 0
/** prefix every id inside one inline svg so markers/defs don't collide across diagrams */
function uniqSvg(svg: string) {
  const pre = `d${++svgN}-`
  const ids = new Set([...svg.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]))
  ids.forEach(i => {
    svg = svg.split(`id="${i}"`).join(`id="${pre}${i}"`)
      .split(`url(#${i})`).join(`url(#${pre}${i})`)
      .split(`href="#${i}"`).join(`href="#${pre}${i}"`)
  })
  return svg
}

const EXT: Record<string, Ext> = {}
Object.keys(extFiles).sort().forEach(k => Object.assign(EXT, extFiles[k].subs || {}))
/** sub id -> extra scenario questions */
const SCEN: Record<string, any[]> = {}
Object.keys(scenFiles).sort().forEach(k => Object.entries(scenFiles[k].subs || {}).forEach(([id, qs]) => { (SCEN[id] ||= []).push(...(qs as any[])) }))

/** sub id -> priority questions */
const PRIO: Record<string, any[]> = {}
Object.values(prioFile).forEach(f => (f.questions || []).forEach((q: any) => { (PRIO[q.sub] ||= []).push(q) }))

const rawObjs = Object.keys(objFiles).sort().map(k => objFiles[k]).sort((a, b) => a.objective - b.objective)

export const objectives: Objective[] = rawObjs.map(o => ({
  n: o.objective,
  title: o.title,
  subs: o.subs.map((s: any): Sub => {
    const ext: Ext = EXT[s.id] || {}
    const diagrams = (s.diagrams || []).map((d: any) => ({ caption: d.caption, svg: uniqSvg(d.svg) }))
    const base = {
      id: s.id, obj: o.objective, title: s.title, isNew: !!s.new,
      docs: s.docs || [], concept: s.concept || '', terms: s.terms || [], syntax: s.syntax || '',
      commands: s.commands || [], tips: s.tips || [], tables: s.tables || [], diagrams,
      gaps: s.gaps || '', ext,
      questions: [
        ...(s.questions || []).map((q: any, i: number): Question => ({
          id: `${s.id}-${i + 1}`, sub: s.id, obj: o.objective,
          type: q.type, q: q.q, options: q.options, answer: q.answer, explain: q.explain,
        })),
        ...(SCEN[s.id] || []).map((q: any, i: number): Question => ({
          id: `${s.id}-s${i + 1}`, sub: s.id, obj: o.objective, scenario: true,
          type: q.type, q: q.q, options: q.options, answer: q.answer, explain: q.explain,
        })),
        ...(PRIO[s.id] || []).map((q: any, i: number): Question => ({
          id: `${s.id}-p${i + 1}`, sub: s.id, obj: o.objective, scenario: true, priority: true,
          type: q.type, q: q.q, options: q.options, answer: q.answer, explain: q.explain,
        })),
      ],
      cards: (s.flashcards || []).map((c: any, i: number): Card => ({
        id: `${s.id}-c${i + 1}`, sub: s.id, obj: o.objective, front: c.front, back: c.back,
      })),
    }
    const text = plain([
      s.title, base.concept, base.syntax, ...base.terms.map((t: any) => t.term + ' ' + t.def),
      ...base.commands.map((c: any) => c.cmd + ' ' + c.desc), ...base.tips,
      ...base.tables.map((t: any) => t.caption + ' ' + t.headers.join(' ') + ' ' + t.rows.flat().join(' ')),
      ...(ext.breakdowns || []).map(b => b.title + ' ' + b.items.map(i => i.part + ' ' + i.does).join(' ')),
      ...(ext.options || []).map(t => t.title + ' ' + t.rows.flat().join(' ')),
    ].join(' \n ')).toLowerCase()
    return { ...base, text }
  }),
}))

const refRaw = Object.values(refFile)[0]
export const refSections: RefSection[] = refRaw.sections.map((r: any) => ({
  id: r.id, title: r.title, html: r.html, text: (r.title + ' ' + plain(r.html)).toLowerCase(),
}))

export const allSubs: Sub[] = objectives.flatMap(o => o.subs)
export const questions: Question[] = allSubs.flatMap(s => s.questions)
export const cards: Card[] = [
  ...allSubs.flatMap(s => s.cards),
  ...(refRaw.flashcards as any[]).map((c, i): Card => ({ id: `ref-c${i + 1}`, sub: 'ref', obj: 0, front: c.front, back: c.back })),
]
/** DOM ids of every navigable article, in reading order */
export const order: string[] = [...allSubs.map(s => 's-' + s.id), ...refSections.map(r => r.id)]
export const subById = new Map(allSubs.map(s => [s.id, s]))

const titleOf = (domId: string) => domId.startsWith('s-')
  ? `${domId.slice(2)} ${subById.get(domId.slice(2))?.title ?? ''}`
  : refSections.find(r => r.id === domId)?.title ?? ''
/** previous / next article in reading order, for the bottom nav cards */
export const neighbor = (domId: string, d: -1 | 1) => {
  const t = order[order.indexOf(domId) + d]
  return t ? titleOf(t) : null
}
