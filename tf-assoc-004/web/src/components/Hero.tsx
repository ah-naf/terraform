import { useState } from 'react'
import { allSubs, objectives, questions, type Sub } from '../data'
import { goTo } from '../route'
import type { Progress } from '../store'

type Filter = null | 'todo' | 'done' | 'g' | 'a' | 'r' | 'u'

/** weakest first: weak > shaky > not started > studied but unrated; solid is skipped */
function nextUp(p: Progress): { s: Sub; why: string } | null {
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
  return { s: best, why: c === 'r' ? 'rated weak' : c === 'a' ? 'rated shaky' : p.studied(best.id) ? 'studied, not rated' : 'not started' }
}

export function Hero({ p }: { p: Progress }) {
  const [f, setF] = useState<Filter>(null)
  const tog = (k: Exclude<Filter, null>) => setF(f === k ? null : k)
  const hit = (sub: Sub) => !f || (f === 'todo' ? !p.studied(sub.id) : f === 'done' ? p.studied(sub.id) : f === 'u' ? !p.conf(sub.id) : p.conf(sub.id) === f)
  const shown = allSubs.filter(hit).length
  const nx = nextUp(p)
  const total = allSubs.length
  const studied = allSubs.filter(s => p.studied(s.id)).length
  const c = { r: 0, a: 0, g: 0 }
  allSubs.forEach(s => { const k = p.conf(s.id); if (k) c[k]++ })
  const pct = Math.round(studied / total * 100)
  return (
    <div className="hero" id="hero">
      <h1>Terraform Associate (004)</h1>
      <p className="lede">Pick a tile to study one sub-objective at a time. Each has tabs: learn, examples, visuals, traps, quiz, cards. Rate your confidence and the quiz can target what is weak.</p>
      <div className="plan" role="group" aria-label="Plan summary. Select a line to highlight matching sub-objectives.">
        <div className="l">Plan: <button className="pl" aria-pressed={f === 'todo'} onClick={() => tog('todo')}><b>{total - studied}</b> to study</button>, <button className="pl" aria-pressed={f === 'done'} onClick={() => tog('done')}><b>{studied}</b> studied</button>.</div>
        <div className="l"><button className="pl add" aria-pressed={f === 'g'} onClick={() => tog('g')}>+ {c.g} solid</button>   <button className="pl chg" aria-pressed={f === 'a'} onClick={() => tog('a')}>~ {c.a} shaky</button>   <button className="pl del" aria-pressed={f === 'r'} onClick={() => tog('r')}>- {c.r} weak</button>   <button className="pl dim" aria-pressed={f === 'u'} onClick={() => tog('u')}># {total - c.g - c.a - c.r} unrated</button></div>
        {f && <div className="l note" role="status">Highlighting {shown} of {total}. Select the line again to clear.</div>}
      </div>
      <div className="nextup">
        {nx ? (
          <>
            <button className="btn primary" onClick={() => goTo('s-' + nx.s.id)}>Study next: {nx.s.id} {nx.s.title}</button>
            <small>{nx.why}</small>
          </>
        ) : (
          <button className="btn primary" onClick={() => goTo('quiz')}>Every sub-objective is solid. Take a mock exam</button>
        )}
      </div>
      <div className="bar-all">
        <div className="pbar" role="progressbar" aria-label="Overall studied" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: pct + '%' }} /></div>
      </div>
      <div className="map" id="map">
        {objectives.map(o => {
          const done = o.subs.filter(s => p.studied(s.id)).length
          return (
            <section className="ocard" id={'op-' + o.n} key={o.n}>
              <h3><span>{o.n}</span>{o.title}<small>{done}/{o.subs.length}</small></h3>
              <div className="pbar"><i style={{ width: done / o.subs.length * 100 + '%' }} /></div>
              <div className="tiles">
                {o.subs.map(s => {
                  const cf = p.conf(s.id), st = p.studied(s.id)
                  const qs = questions.filter(q => q.sub === s.id)
                  const ok = qs.filter(q => p.qres(q.id) === 1).length
                  const tried = qs.some(q => p.qres(q.id) !== undefined)
                  return (
                    <a key={s.id} className={'tile' + (cf ? ' ' + cf : '') + (st ? ' done' : '') + (hit(s) ? '' : ' dim')} href={'#s-' + s.id} title={s.title}>
                      <b>{s.id}</b><span>{s.title}</span>{s.isNew && <em>NEW</em>}<small>{tried ? `quiz ${ok}/${qs.length}` : ''}</small>
                    </a>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
