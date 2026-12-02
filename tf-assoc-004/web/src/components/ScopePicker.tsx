import { objectives } from '../data'
import type { ScopeSel, Scope } from '../util'

const SCOPES: { v: Scope; label: string }[] = [
  { v: 'all', label: 'Everything' },
  { v: 'obj', label: 'Chapters' },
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
          {sel.scope === 'obj' && 'Pick one or more chapters. Every sub-objective inside them is included.'}
          {sel.scope === 'sub' && 'A single sub-objective only.'}
          {sel.scope === 'weak' && 'Sub-objectives rated red or amber, or not yet studied.'}
        </span>
      </div>
      {sel.scope === 'obj' && (
        <fieldset className="field wide chpick">
          <legend className="flabel">
            Chapters <span className="fhint">({sel.objs.length} of {objectives.length} selected)</span>
            <span className="chpick-actions">
              <button type="button" className="linkbtn" onClick={() => set({ ...sel, objs: objectives.map(o => String(o.n)) })}>All</button>
              <button type="button" className="linkbtn" onClick={() => set({ ...sel, objs: [] })}>None</button>
            </span>
          </legend>
          <div className="chips">
            {objectives.map(o => {
              const v = String(o.n), on = sel.objs.includes(v)
              return (
                <label key={o.n} className={'chip' + (on ? ' on' : '')}>
                  <input type="checkbox" checked={on}
                    onChange={() => set({ ...sel, objs: on ? sel.objs.filter(x => x !== v) : [...sel.objs, v] })} />
                  <b>{o.n}</b> <span>{o.title}</span>
                </label>
              )
            })}
          </div>
        </fieldset>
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
