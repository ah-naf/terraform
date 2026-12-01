import { useEffect, useRef, useState } from 'react'
import { allSubs, objectives, questions, type Question } from '../data'
import type { Progress } from '../store'
import { L, inScope, keyBlocked, optionKey, sameSet, shuffle, typeLabel, type ScopeSel } from '../util'
import { Html } from './Html'
import { ScopePicker } from './ScopePicker'

const fmt = (s: number) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')

interface Run { q: Question[]; ans: number[][]; checked: boolean[]; flag: boolean[]; exam: boolean; i: number }

const mkRun = (q: Question[], exam: boolean): Run => ({
  q, ans: q.map(() => []), checked: q.map(() => false), flag: q.map(() => false), exam, i: 0,
})

export function QuizView({ p, active }: { p: Progress; active: boolean }) {
  const [sel, setSel] = useState<ScopeSel>({ scope: 'all', obj: String(objectives[0].n), sub: allSubs[0].id })
  const [n, setN] = useState(20)
  const [exam, setExam] = useState(false)
  const [mins, setMins] = useState(60)
  const [msg, setMsg] = useState('')
  const [run, setRun] = useState<Run | null>(null)
  const [done, setDone] = useState(false)
  const [left, setLeft] = useState(0)
  const topRef = useRef<HTMLDivElement>(null)

  const start = (scope: ScopeSel, count: number, isExam: boolean, minutes: number) => {
    const pool = questions.filter(x => inScope(scope, p, x))
    if (!pool.length) { setMsg('No questions in this scope. Rate some confidence levels red/amber or pick another scope.'); return }
    setMsg('')
    const q = shuffle(pool.slice()).slice(0, Math.max(1, Math.min(count || 20, pool.length)))
    setRun(mkRun(q, isExam)); setDone(false)
    if (isExam) setLeft(Math.max(1, minutes || 60) * 60)
  }

  const running = !!run && !done
  const exm = run?.exam
  useEffect(() => {
    if (!running || !exm) return
    const id = setInterval(() => setLeft(t => t - 1), 1000)
    return () => clearInterval(id)
  }, [running, exm])
  useEffect(() => { if (running && exm && left <= 0) setDone(true) }, [left, running, exm])
  useEffect(() => { if (done) topRef.current?.scrollIntoView() }, [done])

  const act = useRef<(e: KeyboardEvent) => void>(() => {})
  useEffect(() => { const h = (e: KeyboardEvent) => act.current(e); addEventListener('keydown', h); return () => removeEventListener('keydown', h) }, [])
  act.current = e => {
    if (!active || !run || done || keyBlocked(e)) return
    const q = run.q[run.i], a = run.ans[run.i], locked = !run.exam && run.checked[run.i]
    const pos = optionKey(e.key)
    if (pos >= 0 && pos < q.options.length && !locked) {
      e.preventDefault()
      const v = q.type === 'multi' ? (a.includes(pos) ? a.filter(x => x !== pos) : [...a, pos]) : [pos]
      setRun({ ...run, ans: run.ans.map((x, k) => (k === run.i ? v : x)) })
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (!run.exam && !locked) { if (a.length) setRun({ ...run, checked: run.checked.map((x, k) => (k === run.i ? true : x)) }) }
      else if (run.i < run.q.length - 1) setRun({ ...run, i: run.i + 1 })
    } else if (e.key === 'ArrowRight' && run.i < run.q.length - 1) setRun({ ...run, i: run.i + 1 })
    else if (e.key === 'ArrowLeft' && run.i > 0) setRun({ ...run, i: run.i - 1 })
  }

  if (run && done) {
    const res = run.q.map((q, i) => sameSet(q.answer, run.ans[i]))
    const ok = res.filter(Boolean).length, pct = Math.round(ok / run.q.length * 100)
    const bySub: Record<string, { n: number; ok: number }> = {}
    run.q.forEach((q, i) => { const b = bySub[q.sub] || (bySub[q.sub] = { n: 0, ok: 0 }); b.n++; if (res[i]) b.ok++ })
    const weak = Object.entries(bySub).filter(([, b]) => b.ok < b.n)
    return (
      <div className="panel" ref={topRef}>
        <h2>Result</h2>
        <div className={'score ' + (pct >= 70 ? 'pass' : 'fail')}>{pct}%</div>
        <p>{ok} of {run.q.length} correct. The real exam does not publish a fixed pass mark; 70%+ here is a comfortable target.</p>
        {weak.length > 0 && <p><b>Sub-objectives to revisit:</b> {weak.map(([k, b], i) => <span key={k}>{i > 0 && ', '}<a href={'#s-' + k}>{k}</a> ({b.ok}/{b.n})</span>)}</p>}
        <div className="qnav">
          <button className="btn primary" onClick={() => setRun(null)}>New quiz</button>
          <button className="btn" disabled={ok === run.q.length} onClick={() => { setRun(mkRun(shuffle(run.q.filter((_, i) => !res[i])), false)); setDone(false) }}>Retry wrong answers</button>
        </div>
        <h3 style={{ marginTop: 22 }}>Review of wrong answers</h3>
        {ok === run.q.length ? <p>No wrong answers. Nice.</p> : run.q.map((q, i) => res[i] ? null : (
          <div className="rev" key={q.id}>
            <div className="qtext">{i + 1}. <Html as="span" html={q.q} /></div>
            <p>Your answer: {run.ans[i].length ? run.ans[i].map((x, k) => <span key={x}>{k > 0 && '; '}{L[x]}. <Html as="span" html={q.options[x]} /></span>) : <i>none</i>}</p>
            <p>Correct: <b>{q.answer.map((x, k) => <span key={x}>{k > 0 && '; '}{L[x]}. <Html as="span" html={q.options[x]} /></span>)}</b></p>
            <p><Html as="span" html={q.explain} /> <a href={'#s-' + q.sub}>Open {q.sub} notes</a></p>
          </div>
        ))}
      </div>
    )
  }

  if (run) {
    const q = run.q[run.i], a = run.ans[run.i]
    const locked = !run.exam && run.checked[run.i]
    const multi = q.type === 'multi'
    const upd = (patch: Partial<Run>) => setRun({ ...run, ...patch })
    const setAns = (v: number[]) => upd({ ans: run.ans.map((x, k) => (k === run.i ? v : x)) })
    const finish = () => {
      const un = run.ans.filter(x => !x.length).length
      if (!un || confirm(`${un} question(s) unanswered. Finish anyway?`)) setDone(true)
    }
    const flagged = run.flag.map((f, i) => (f ? i + 1 : 0)).filter(Boolean)
    return (
      <div className="panel">
        <div className="qhead">
          <span>Question {run.i + 1} / {run.q.length} · {typeLabel(q.type)}</span>
          <span>{run.exam ? <>⏱ <b>{fmt(Math.max(left, 0))}</b></> : 'practice'}</span>
        </div>
        <Html html={q.q} className="qtext" />
        <div className="opts" role={multi ? 'group' : 'radiogroup'}>
          {q.options.map((o, i) => {
            let cls = 'opt'
            if (a.includes(i)) cls += ' sel'
            if (locked) { if (q.answer.includes(i)) cls += ' right'; else if (a.includes(i)) cls += ' wrong' }
            return (
              <label key={i} className={cls}>
                <input type={multi ? 'checkbox' : 'radio'} name="o" checked={a.includes(i)} disabled={locked}
                  onChange={() => setAns(multi ? (a.includes(i) ? a.filter(x => x !== i) : [...a, i]) : [i])} />
                <span><b>{L[i]}.</b> <Html as="span" html={o} /></span>
              </label>
            )
          })}
        </div>
        {!locked && <p className="kbdhint">Keys: <kbd>A</kbd>–<kbd>{L[q.options.length - 1]}</kbd> pick, <kbd>Enter</kbd> {run.exam ? 'next' : 'check'}, <kbd>←</kbd> <kbd>→</kbd> move</p>}
        {locked && (
          <div className="fb"><b>{sameSet(q.answer, a) ? 'Correct.' : 'Incorrect.'}</b> Answer: {q.answer.map(i => L[i]).join(', ')}. <Html as="span" html={q.explain} /></div>
        )}
        <div className="qnav">
          <button className="btn" disabled={!run.i} onClick={() => upd({ i: run.i - 1 })}>Previous</button>
          {!run.exam && !locked && (
            <button className="btn primary" onClick={() => { if (a.length) upd({ checked: run.checked.map((x, k) => (k === run.i ? true : x)) }) }}>Check answer</button>
          )}
          <button className="btn" disabled={run.i >= run.q.length - 1} onClick={() => upd({ i: run.i + 1 })}>Next</button>
          {run.exam && (
            <button className="btn" aria-pressed={run.flag[run.i]} onClick={() => upd({ flag: run.flag.map((x, k) => (k === run.i ? !x : x)) })}>
              {run.flag[run.i] ? 'Unflag' : 'Flag for review'}
            </button>
          )}
          <button className="btn" style={{ marginLeft: 'auto' }} onClick={finish}>Finish</button>
        </div>
        {run.exam && (
          <p style={{ font: '14px var(--sans)', color: 'var(--muted)' }}>
            Answered {run.ans.filter(x => x.length).length} of {run.q.length}{flagged.length > 0 && ` · flagged: ${flagged.join(', ')}`}
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="panel">
      <h2>Quiz</h2>
      <div className="form">
        <ScopePicker sel={sel} set={setSel} allLabel="All objectives (mixed)" />
        <label>Questions<input type="number" min={1} max={200} value={n} onChange={e => setN(+e.target.value)} /></label>
        <label>Mode
          <select value={exam ? 'exam' : 'practice'} onChange={e => setExam(e.target.value === 'exam')}>
            <option value="practice">Practice (feedback after each answer)</option>
            <option value="exam">Exam (timer, results at the end)</option>
          </select>
        </label>
        <label>Timer minutes (exam mode)<input type="number" min={1} max={180} value={mins} onChange={e => setMins(+e.target.value)} /></label>
      </div>
      <div className="qnav">
        <button className="btn primary" onClick={() => start(sel, n, exam, mins)}>Start quiz</button>
        <button className="btn" onClick={() => { const all: ScopeSel = { ...sel, scope: 'all' }; setSel(all); setN(57); setExam(true); setMins(60); start(all, 57, true, 60) }}>Mock exam: 57 questions, 60 minutes</button>
      </div>
      <p role="alert" style={{ color: 'var(--bad)' }}>{msg}</p>
    </div>
  )
}
