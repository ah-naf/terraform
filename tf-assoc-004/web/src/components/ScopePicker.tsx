import { allSubs, objectives } from '../data'
import type { ScopeSel, Scope } from '../util'

export function ScopePicker({ sel, set, allLabel }: { sel: ScopeSel; set: (s: ScopeSel) => void; allLabel: string }) {
  return (
    <>
      <label>Scope
        <select value={sel.scope} onChange={e => set({ ...sel, scope: e.target.value as Scope })}>
          <option value="all">{allLabel}</option>
          <option value="obj">One objective</option>
          <option value="sub">One sub-objective</option>
          <option value="weak">Weak areas (red, amber, or not yet studied)</option>
        </select>
      </label>
      <label hidden={sel.scope !== 'obj'}>Objective
        <select value={sel.obj} onChange={e => set({ ...sel, obj: e.target.value })}>
          {objectives.map(o => <option key={o.n} value={o.n}>{o.n}. {o.title}</option>)}
        </select>
      </label>
      <label hidden={sel.scope !== 'sub'}>Sub-objective
        <select value={sel.sub} onChange={e => set({ ...sel, sub: e.target.value })}>
          {allSubs.map(s => <option key={s.id} value={s.id}>{s.id} — {s.title}</option>)}
        </select>
      </label>
    </>
  )
}
