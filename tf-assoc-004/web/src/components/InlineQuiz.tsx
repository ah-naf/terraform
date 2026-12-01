import { useEffect, useMemo, useRef, useState } from 'react'
import type { Question } from '../data'
import { setQres } from '../store'
import { L, keyBlocked, optionKey, sameSet, shuffle } from '../util'
import { Html } from './Html'

const AMBIG = /\b(above|both|none of|all of the|a and b|b and c)\b/i
const LETTERREF = /\b(?:option|choice|answer)s?\s+\(?[A-E]\b|^\s*[A-E][.)]\s/i

/** shuffle options unless the wording refers to option letters / positions */
const mkPerm = (q: Question) => {
  const idx = q.options.map((_, k) => k)
  const safe = q.type !== 'tf' && !q.options.some(o => AMBIG.test(o)) && !LETTERREF.test(q.explain)
  return safe ? shuffle(idx) : idx
}

function Player({ qs, retry }: { qs: Question[]; retry: (qs: Question[]) => void }) {
  const [i, setI] = useState(0)
  const [res, setRes] = useState<boolean[]>([])
  const [picks, setPicks] = useState<number[]>([])
  const [done, setDone] = useState(false)
  const q = qs[i]
  const perm = useMemo(() => (q ? mkPerm(q) : []), [q])
  const root = useRef<HTMLDivElement>(null)
  const act = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => { const h = (e: KeyboardEvent) => act.current(e); addEventListener('keydown', h); return () => removeEventListener('keydown', h) }, [])

  if (!q) {
    const ok = res.filter(Boolean).length
    const wrong = qs.filter((_, k) => !res[k])
    return (
      <div className="qp qsum">
        <div className={'score ' + (ok === qs.length ? 'pass' : ok >= qs.length / 2 ? '' : 'fail')}>{ok}/{qs.length}</div>
        <p>{ok === qs.length ? 'All correct. Rate this sub-objective Solid if it feels easy.' : `${wrong.length} to review. Retry only the misses, or reread the Traps tab.`}</p>
        <div className="qnav" style={{ justifyContent: 'center' }}>
          {wrong.length > 0 && <button className="btn primary" onClick={() => retry(wrong)}>Retry wrong ({wrong.length})</button>}
          <button className="btn" onClick={() => retry(qs)}>Retry all</button>
        </div>
      </div>
    )
  }

  const multi = q.type === 'multi'
  const ok = sameSet(q.answer, picks)
  const toggle = (o: number) => {
    if (done) return
    setPicks(multi ? (picks.includes(o) ? picks.filter(x => x !== o) : [...picks, o]) : [o])
  }
  const check = () => { setDone(true); setRes([...res, ok]); setQres(q.id, ok) }
  const next = () => { setI(i + 1); setPicks([]); setDone(false) }
  act.current = e => {
    const r = root.current
    if (!r || r.offsetParent === null || keyBlocked(e, r)) return
    if (!r.closest('.sub')?.classList.contains('cur') && !r.contains(document.activeElement)) return
    const pos = optionKey(e.key)
    if (pos >= 0 && pos < perm.length && !done) { e.preventDefault(); toggle(perm[pos]) }
    else if (e.key === 'Enter') {
      if (!done && picks.length) { e.preventDefault(); check() } else if (done) { e.preventDefault(); next() }
    }
  }
  return (
    <div className="qp" ref={root}>
      <div className="qhead">
        <span>Question {i + 1} of {qs.length} · {multi ? 'select all that apply' : q.type === 'tf' ? 'true / false' : 'pick one'}</span>
        <span className="dots" aria-hidden="true">
          {qs.map((_, k) => <i key={k} className={k < res.length ? (res[k] ? 'ok' : 'no') : k === i ? 'cur' : ''} />)}
        </span>
      </div>
      <Html html={q.q} className="qtext" />
      <div className="opts" role={multi ? 'group' : 'radiogroup'}>
        {perm.map((o, pos) => {
          let cls = 'opt'
          if (done) { if (q.answer.includes(o)) cls += ' right'; else if (picks.includes(o)) cls += ' wrong' }
          else if (picks.includes(o)) cls += ' sel'
          return (
            <label key={o} className={cls}>
              <input type={multi ? 'checkbox' : 'radio'} name={'q' + q.id} checked={picks.includes(o)} disabled={done} onChange={() => toggle(o)} />
              <span><b>{L[pos]}.</b> <Html html={q.options[o]} as="span" /></span>
            </label>
          )
        })}
      </div>
      {!done && <p className="kbdhint">Keys: <kbd>A</kbd>–<kbd>{L[perm.length - 1]}</kbd> pick, <kbd>Enter</kbd> check</p>}
      {done && (
        <div className={'fb ' + (ok ? 'ok' : 'no')} role="status">
          <b>{ok ? 'Correct.' : 'Not quite.'}</b> <Html html={q.explain} as="span" />
        </div>
      )}
      <div className="qnav">
        {!done && <button className="btn primary" disabled={!picks.length} onClick={check}>Check answer</button>}
        {done && <button className="btn primary" autoFocus onClick={next}>{i < qs.length - 1 ? 'Next question' : 'See score'}</button>}
      </div>
    </div>
  )
}

export function InlineQuiz({ qs }: { qs: Question[] }) {
  const [deck, setDeck] = useState<{ n: number; qs: Question[] }>({ n: 0, qs })
  return <Player key={deck.n} qs={deck.qs} retry={x => setDeck({ n: deck.n + 1, qs: x })} />
}
