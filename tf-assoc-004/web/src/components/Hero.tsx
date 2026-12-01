import { useState } from 'react'
import { allSubs, objectives, questions, type Sub } from '../data'
import type { Progress } from '../store'

type Filter = null | 'todo' | 'done' | 'g' | 'a' | 'r' | 'u'

/** weakest first: weak > shaky > not started > studied but unrated; solid is skipped */
function nextUp(p: Progress): { s: Sub; why: string; cls: string } | null {
  const score = (s: Sub) => {
    const c = p.conf(s.id)
    if (c === 'r') return 0
    if (c === 'a') return 1
    if (c === 'g') return 9
    return p.studied(s.id) ? 3 : 2
  }
  let best: Sub | null = null
  for (const s of allSubs) if (score(s) < 9 && (!best || score(s) < score(best))) best = s
  if (!best) return null
  const c = p.conf(best.id)
  if (c === 'r') return { s: best, why: 'You rated this weak.', cls: 'r' }
  if (c === 'a') return { s: best, why: 'You rated this shaky.', cls: 'a' }
  if (p.studied(best.id)) return { s: best, why: 'Studied, but not rated yet. Rate how confident you feel.', cls: '' }
  return { s: best, why: "You haven't started this one.", cls: '' }
}

export function Hero({ p }: { p: Progress }) {
  const [f, setF] = useState<Filter>(null)
  const tog = (k: Exclude<Filter, null>) => setF(f === k ? null : k)
  const hit = (s: Sub) => !f || (f === 'todo' ? !p.studied(s.id) : f === 'done' ? p.studied(s.id) : f === 'u' ? !p.conf(s.id) : p.conf(s.id) === f)

  const total = allSubs.length
  const studied = allSubs.filter(s => p.studied(s.id)).length
  const c = { r: 0, a: 0, g: 0 }
  allSubs.forEach(s => { const k = p.conf(s.id); if (k) c[k]++ })
  const u = total - c.g - c.a - c.r
  const shown = allSubs.filter(hit).length
  const nx = nextUp(p)

  const parts = [c.r && `${c.r} weak`, c.a && `${c.a} shaky`, c.g && `${c.g} solid`].filter(Boolean).join(', ')
  const advice = c.r ? 'Fix the weak ones first.' : c.a ? 'Firm up the shaky ones.' : u === total ? 'Rate your confidence as you go and this page will point to what to study next.' : u ? 'Rate the rest to see what needs work.' : 'Everything is solid. Take a mock exam.'
  const answered = questions.filter(q => p.qres(q.id) !== undefined)
  const right = answered.filter(q => p.qres(q.id) === 1).length

  const segs = [['g', c.g, 'solid'], ['a', c.a, 'shaky'], ['r', c.r, 'weak'], ['u', u, 'unrated']] as const
  const chips: [Exclude<Filter, null>, string, string][] = [
    ['r', `${c.r} weak`, 'r'], ['a', `${c.a} shaky`, 'a'], ['g', `${c.g} solid`, 'g'], ['u', `${u} unrated`, ''],
    ['todo', `${total - studied} not studied`, ''], ['done', `${studied} studied`, ''],
  ]

  return (
    <div className="home" id="hero">
      <h1>{studied} of {total} studied.</h1>
      <p className="sub-line">{parts ? `${parts}. ` : ''}{advice}</p>
      <p className="acc">{answered.length ? `Quiz accuracy ${Math.round(right / answered.length * 100)}% over ${answered.length} answered.` : 'No quiz answers yet. Each sub-objective has its own quiz tab.'}</p>

      {nx ? (
        <a className={'cont ' + nx.cls} href={'#s-' + nx.s.id}>
          <div className="t"><b><i>{nx.s.id}</i>{nx.s.title}</b><span>{nx.why}</span></div>
          <span className="go">Continue</span>
        </a>
      ) : (
        <a className="cont g" href="#quiz">
          <div className="t"><b>Every sub-objective is rated solid</b><span>Test yourself under exam conditions.</span></div>
          <span className="go">Start mock exam</span>
        </a>
      )}

      <div className="cover" role="group" aria-label="Confidence across all sub-objectives">
        {segs.map(([k, n, label]) => n > 0 && (
          <button key={k} data-k={k} style={{ flexGrow: n, flexBasis: 0 }} aria-pressed={f === k} title={`${n} ${label}`} aria-label={`${n} ${label}. Highlight these.`} onClick={() => tog(k)} />
        ))}
      </div>
      <div className="chips" role="group" aria-label="Highlight sub-objectives">
        {chips.map(([k, label, dot]) => (
          <button key={k} className="chip" aria-pressed={f === k} onClick={() => tog(k)}>
            {(dot || k === 'u') && <span className={'dot ' + dot} aria-hidden="true" />}{label}
          </button>
        ))}
        {f && <span className="note" role="status">Showing {shown} of {total}. Select the filter again to clear.</span>}
      </div>
      <div className="jump">
        <a className="btn" href="#quiz">Take a quiz</a>
        <a className="btn" href="#cards">Review flashcards</a>
      </div>

      <div className="board" id="map">
        {objectives.map(o => (
          <section className="obj" id={'op-' + o.n} key={o.n}>
            <h3><span className="n">{o.n}</span>{o.title}<small>{o.subs.filter(s => p.studied(s.id)).length}/{o.subs.length}</small></h3>
            <ul>
              {o.subs.map(s => {
                const qs = questions.filter(q => q.sub === s.id)
                const tried = qs.some(q => p.qres(q.id) !== undefined)
                const ok = qs.filter(q => p.qres(q.id) === 1).length
                return (
                  <li key={s.id}>
                    <a className={'row' + (hit(s) ? '' : ' dim')} href={'#s-' + s.id}>
                      <span className={'dot ' + (p.conf(s.id) || '')} aria-hidden="true" />
                      <span className="id">{s.id}</span>
                      <span className="ti">{s.title}{s.isNew && <em>NEW</em>}</span>
                      <span className="meta">{tried && `${ok}/${qs.length} `}{p.studied(s.id) && <span className="ok" aria-label="studied">✓</span>}</span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
