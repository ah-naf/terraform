import { objectives } from '../data'
import type { ScopeSel, Scope } from '../util'

const SCOPES: { v: Scope; label: string }[] = [
  { v: 'all', label: 'Everything' },
  { v: 'obj', label: 'One chapter' },
  { v: 'sub', label: 'One sub-objective' },
  { v: 'weak', label: 'Weak areas' },
]

// Dropdowns are rendered only for the active scope (a `hidden` attribute lost to `.form label{display:flex}`,
// which made the objective/sub-objective selects look active while the scope stayed "all").
export function ScopePicker({ sel, set, allLabel }: { sel: ScopeSel; set: (s: ScopeSel) => void; allLabel: string }) {
  return (
    <>
      <div className="field wide">
        <span className="flabel">What to cover</span>
        <div className="seg scopeseg" role="radiogroup" aria-label="Scope">
          {SCOPES.map(s => (
            <button key={s.v} type="button" role="radio" aria-checked={sel.scope === s.v} aria-pressed={sel.scope === s.v}
              onClick={() => set({ ...sel, scope: s.v })} title={s.v === 'all' ? allLabel : undefined}>{s.label}</button>
          ))}
        </div>
        <span className="fhint">
          {sel.scope === 'all' && allLabel}
          {sel.scope === 'obj' && 'Every sub-objective inside the chapter.'}
          {sel.scope === 'sub' && 'A single sub-objective only.'}
          {sel.scope === 'weak' && 'Sub-objectives rated red or amber, or not yet studied.'}
        </span>
      </div>
      {sel.scope === 'obj' && (
        <label className="wide">Chapter
          <select value={sel.obj} onChange={e => set({ ...sel, obj: e.target.value })}>
            {objectives.map(o => <option key={o.n} value={o.n}>{o.n}. {o.title}</option>)}
          </select>
        </label>
      )}
      {sel.scope === 'sub' && (
        <label className="wide">Sub-objective
          <select value={sel.sub} onChange={e => set({ ...sel, sub: e.target.value })}>
            {objectives.map(o => (
              <optgroup key={o.n} label={`${o.n}. ${o.title}`}>
                {o.subs.map(s => <option key={s.id} value={s.id}>{s.id} — {s.title}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
      )}
    </>
  )
}
