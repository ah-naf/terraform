import { useEffect, useMemo, useRef, useState } from 'react'
import { allSubs, objectives, questions, subById, type Question } from '../data'
import { takeQuiz } from '../launch'
import { recordRun, type Progress } from '../store'
import { L, inScope, keyBlocked, optionKey, sameSet, shuffle, typeLabel, type ScopeSel } from '../util'
import { Html } from './Html'
import { ScopePicker } from './ScopePicker'

const fmt = (s: number) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')

interface Run { q: Question[]; ans: number[][]; checked: boolean[]; flag: boolean[]; exam: boolean; i: number; label: string }

const mkRun = (q: Question[], exam: boolean, label: string): Run => ({
  q, ans: q.map(() => []), checked: q.map(() => false), flag: q.map(() => false), exam, i: 0, label,
})

const scopeLabel = (s: ScopeSel) =>
  s.scope === 'obj' ? (s.objs.length === 1
    ? `Chapter ${s.objs[0]}: ${objectives.find(o => String(o.n) === s.objs[0])?.title ?? ''}`
    : `Chapters ${s.objs.slice().sort((a, b) => +a - +b).join(', ')}`)
    : s.scope === 'sub' ? `${s.sub} ${subById.get(s.sub)?.title ?? ''}`
      : s.scope === 'weak' ? 'Weak areas' : 'All chapters'

export function QuizView({ p, active }: { p: Progress; active: boolean }) {
  const [sel, setSel] = useState<ScopeSel>({ scope: 'all', objs: [String(objectives[0].n)], sub: allSubs[0].id })
  const [n, setN] = useState(20)
  const [exam, setExam] = useState(false)
  const [scen, setScen] = useState(false)
  const [mins, setMins] = useState(60)
  const [msg, setMsg] = useState('')
  const [run, setRun] = useState<Run | null>(null)
  const [done, setDone] = useState(false)
  const [left, setLeft] = useState(0)
  const topRef = useRef<HTMLDivElement>(null)
  const logged = useRef<Run | null>(null)

  /* save the quiz to History once, when it finishes or is quit. Only answered questions are kept. */
  const save = (r: Run) => {
    if (logged.current === r) return
    logged.current = r
    const items = r.q.flatMap((q, i) => r.ans[i].length ? [{ id: q.id, a: r.ans[i], ok: sameSet(q.answer, r.ans[i]) }] : [])
    if (!items.length) return
    const okIds = new Set(items.filter(x => x.ok).map(x => x.id))
    recordRun({ label: r.label, exam: r.exam, n: r.q.length, ok: okIds.size, wrong: r.q.filter(q => !okIds.has(q.id)).map(q => q.id), items })
  }
  useEffect(() => { if (run && done) save(run) }, [run, done]) // eslint-disable-line react-hooks/exhaustive-deps

  /* "Practise these" from the History tab */
  useEffect(() => {
    if (!active) return
    const job = takeQuiz()
    if (!job) return
    const ids = new Set(job.ids)
    const q = shuffle(questions.filter(x => ids.has(x.id)))
    if (q.length) { setRun(mkRun(q, false, job.label)); setDone(false) }
  }, [active])

  const pool = useMemo(() => questions.filter(x => inScope(sel, p, x) && (!scen || x.scenario)), [sel, p, scen])
  const count = Math.max(1, Math.min(n || 20, pool.length))

  const start = (scope: ScopeSel, cnt: number, isExam: boolean, minutes: number, onlyScen = scen) => {
    const all = questions.filter(x => inScope(scope, p, x) && (!onlyScen || x.scenario))
    if (!all.length) { setMsg('No questions in this scope. Rate some confidence levels red/amber or pick another scope.'); return }
    setMsg('')
    const q = [...shuffle(all.filter(x => x.priority)), ...shuffle(all.filter(x => !x.priority))].slice(0, Math.max(1, Math.min(cnt || 20, all.length)))
    setRun(mkRun(q, isExam, scopeLabel(scope) + (onlyScen ? ' · scenario' : ''))); setDone(false)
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
  useEffect(() => { if (run) topRef.current?.scrollIntoView({ block: 'start' }) }, [done, run?.i, !!run]) // eslint-disable-line react-hooks/exhaustive-deps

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

  /* ---------- results ---------- */
  if (run && done) {
    const res = run.q.map((q, i) => sameSet(q.answer, run.ans[i]))
    const ok = res.filter(Boolean).length, pct = Math.round(ok / run.q.length * 100)
    const bySub: Record<string, { n: number; ok: number }> = {}
    run.q.forEach((q, i) => { const b = bySub[q.sub] || (bySub[q.sub] = { n: 0, ok: 0 }); b.n++; if (res[i]) b.ok++ })
    const rows = Object.entries(bySub).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    return (
      <div className="panel quiz" ref={topRef}>
        <p className="qlabel">{run.label} · {run.exam ? 'exam' : 'practice'}</p>
        <div className="resulthead">
          <div className={'score ' + (pct >= 70 ? 'pass' : 'fail')}>{pct}%</div>
          <div>
            <b>{ok} of {run.q.length} correct</b>
            <p>The real exam does not publish a fixed pass mark; 70%+ here is a comfortable target.</p>
          </div>
        </div>
        <div className="qnav">
          <button className="btn primary" onClick={() => setRun(null)}>New quiz</button>
          <button className="btn" disabled={ok === run.q.length} onClick={() => { setRun(mkRun(shuffle(run.q.filter((_, i) => !res[i])), false, run.label + ' · retry')); setDone(false) }}>Retry wrong answers</button>
        </div>

        <h3>By sub-objective</h3>
        <ul className="bysub">
          {rows.map(([k, b]) => (
            <li key={k}>
              <a href={'#s-' + k}><b>{k}</b> {subById.get(k)?.title}</a>
              <span className={b.ok === b.n ? 'good' : 'bad'}>{b.ok}/{b.n}</span>
              <i><i style={{ width: `${(b.ok / b.n) * 100}%` }} /></i>
            </li>
          ))}
        </ul>

        <h3>Review of wrong answers</h3>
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

  /* ---------- running ---------- */
  if (run) {
    const q = run.q[run.i], a = run.ans[run.i]
    const locked = !run.exam && run.checked[run.i]
    const multi = q.type === 'multi'
    const last = run.i >= run.q.length - 1
    const upd = (patch: Partial<Run>) => setRun({ ...run, ...patch })
    const setAns = (v: number[]) => upd({ ans: run.ans.map((x, k) => (k === run.i ? v : x)) })
    const check = () => { if (a.length) upd({ checked: run.checked.map((x, k) => (k === run.i ? true : x)) }) }
    const finish = () => {
      const un = run.ans.filter(x => !x.length).length
      if (!un || confirm(`${un} question(s) unanswered. Finish anyway?`)) setDone(true)
    }
    const quit = () => {
      const some = run.ans.some(x => x.length)
      if (!confirm(some ? 'Quit this quiz? Questions you answered are saved to History.' : 'Quit this quiz?')) return
      save(run); setRun(null)
    }
    const answered = run.ans.filter(x => x.length).length
    const flagged = run.flag.filter(Boolean).length
    const correct = run.q.filter((x, i) => run.checked[i] && sameSet(x.answer, run.ans[i])).length
    const sub = subById.get(q.sub)

    let primary: { label: string; on: () => void; disabled?: boolean }
    if (!run.exam && !locked) primary = { label: 'Check answer', on: check, disabled: !a.length }
    else if (!last) primary = { label: 'Next question', on: () => upd({ i: run.i + 1 }) }
    else primary = { label: run.exam ? 'Finish exam' : 'See results', on: finish }

    return (
      <div className="panel quiz" ref={topRef}>
        <div className="qbar">
          <span className="qlabel">{run.label}</span>
          <button className="linkbtn" onClick={quit}>Quit</button>
        </div>
        <div className="qprog" role="progressbar" aria-valuemin={0} aria-valuemax={run.q.length} aria-valuenow={run.i + 1}>
          <i style={{ width: `${((run.i + 1) / run.q.length) * 100}%` }} />
        </div>
        <div className="qhead">
          <span>Q {run.i + 1} / {run.q.length}</span>
          {run.exam
            ? <span className={'timer' + (left < 300 ? ' low' : '')}>⏱ {fmt(Math.max(left, 0))}</span>
            : <span>{correct} correct</span>}
        </div>
        <div className="qmeta">
          <a href={'#s-' + q.sub} className="qtag">{q.sub}{sub ? ` · ${sub.title}` : ''}</a>
          {q.priority && <span className="qscen">priority</span>}{q.scenario && !q.priority && <span className="qscen">scenario</span>}
          <span className="qtype">{typeLabel(q.type)}{multi ? ' · pick all that apply' : ''}</span>
        </div>
        <Html html={q.q} className="qtext" />
        <div className="opts" role={multi ? 'group' : 'radiogroup'}>
          {q.options.map((o, i) => {
            let cls = 'opt'
            if (a.includes(i)) cls += ' sel'
            if (locked) { if (q.answer.includes(i)) cls += ' right'; else if (a.includes(i)) cls += ' wrong' }
            return (
              <label key={i} className={cls}>
                <input type={multi ? 'checkbox' : 'radio'} name={'o-' + q.id} checked={a.includes(i)} disabled={locked}
                  onChange={() => setAns(multi ? (a.includes(i) ? a.filter(x => x !== i) : [...a, i]) : [i])} />
                <b className="olet">{L[i]}</b>
                <Html as="span" html={o} />
              </label>
            )
          })}
        </div>
        {locked && (
          <div className={'fb ' + (sameSet(q.answer, a) ? 'ok' : 'no')}>
            <b>{sameSet(q.answer, a) ? 'Correct.' : 'Incorrect.'}</b> Answer: {q.answer.map(i => L[i]).join(', ')}. <Html as="span" html={q.explain} />
          </div>
        )}
        <div className="qactions">
          <button className="btn" disabled={!run.i} onClick={() => upd({ i: run.i - 1 })} aria-label="Previous question">← Prev</button>
          {run.exam && (
            <button className="btn" aria-pressed={run.flag[run.i]} onClick={() => upd({ flag: run.flag.map((x, k) => (k === run.i ? !x : x)) })}>
              {run.flag[run.i] ? '⚑ Flagged' : '⚐ Flag'}
            </button>
          )}
          <button className="btn primary" disabled={primary.disabled} onClick={primary.on}>{primary.label}</button>
        </div>
        <p className="kbdhint">Keys: <kbd>A</kbd>–<kbd>{L[q.options.length - 1]}</kbd> pick, <kbd>Enter</kbd> {run.exam ? 'next' : 'check / next'}, <kbd>←</kbd> <kbd>→</kbd> move</p>

        <details className="qmap">
          <summary>
            Question map · answered {answered}/{run.q.length}{run.exam && flagged > 0 && ` · ${flagged} flagged`}
          </summary>
          <div className="qgrid">
            {run.q.map((x, i) => {
              let cls = ''
              if (i === run.i) cls += ' cur'
              if (!run.exam && run.checked[i]) cls += sameSet(x.answer, run.ans[i]) ? ' ok' : ' no'
              else if (run.ans[i].length) cls += ' done'
              if (run.flag[i]) cls += ' flag'
              return <button key={x.id} className={cls} aria-current={i === run.i} onClick={() => upd({ i })}>{i + 1}</button>
            })}
          </div>
          <button className="btn" onClick={finish}>Finish now</button>
        </details>
      </div>
    )
  }

  /* ---------- setup ---------- */
  return (
    <div className="quiz">
      <div className="panel">
        <h2>Quiz</h2>
        <p className="lede">Build a custom quiz, take a whole chapter, or sit a timed mock exam.</p>
        <div className="form">
          <ScopePicker sel={sel} set={setSel} allLabel="Mixed questions from every chapter." />
          <div className="field">
            <span className="flabel">Mode</span>
            <div className="seg" role="radiogroup" aria-label="Mode">
              <button type="button" role="radio" aria-checked={!exam} aria-pressed={!exam} onClick={() => setExam(false)}>Practice</button>
              <button type="button" role="radio" aria-checked={exam} aria-pressed={exam} onClick={() => setExam(true)}>Exam</button>
            </div>
            <span className="fhint">{exam ? 'Timer on, results at the end.' : 'See the answer after each question.'}</span>
          </div>
          <div className="field">
            <span className="flabel">Question style</span>
            <div className="seg" role="radiogroup" aria-label="Question style">
              <button type="button" role="radio" aria-checked={!scen} aria-pressed={!scen} onClick={() => setScen(false)}>All questions</button>
              <button type="button" role="radio" aria-checked={scen} aria-pressed={scen} onClick={() => setScen(true)}>Scenario only</button>
            </div>
            <span className="fhint">{scen ? 'Exam-style situations: snippets, errors, trade-offs.' : 'Recall and scenario questions mixed.'}</span>
          </div>
          <div className="field">
            <label className="flabel" htmlFor="q-n">Questions</label>
            <div className="numrow">
              <input id="q-n" type="number" inputMode="numeric" min={1} max={pool.length || 1} value={n} onChange={e => setN(+e.target.value)} />
              <button type="button" className="btn" disabled={!pool.length} onClick={() => setN(pool.length)}>All {pool.length}</button>
            </div>
            <span className="fhint">{pool.length} available in this scope</span>
          </div>
          {exam && (
            <label>Timer (minutes)
              <input type="number" inputMode="numeric" min={1} max={180} value={mins} onChange={e => setMins(+e.target.value)} />
            </label>
          )}
        </div>
        <button className="btn primary big" disabled={!pool.length} onClick={() => start(sel, n, exam, mins)}>
          {pool.length ? `Start ${count} question${count > 1 ? 's' : ''}` : sel.scope === 'obj' && !sel.objs.length ? 'Pick at least one chapter' : 'No questions in this scope'}
        </button>
        {msg && <p role="alert" className="err">{msg}</p>}
      </div>

      <div className="panel mock">
        <div>
          <h3>Mock exam</h3>
          <p>57 questions from all chapters, 60 minutes, results at the end.</p>
        </div>
        <button className="btn primary" onClick={() => start({ ...sel, scope: 'all' }, 57, true, 60, false)}>Start mock exam</button>
      </div>

      <h3 className="chhead">Quiz by chapter</h3>
      <p className="lede">All {scen ? 'scenario ' : ''}questions from every sub-objective in the chapter, shuffled. Uses the mode chosen above ({exam ? 'exam' : 'practice'}{scen ? ', scenario only' : ''}).</p>
      <div className="chgrid">
        {objectives.map(o => {
          const total = o.subs.reduce((t, s) => t + s.questions.filter(x => !scen || x.scenario).length, 0)
          const scope: ScopeSel = { ...sel, scope: 'obj', objs: [String(o.n)] }
          return (
            <button key={o.n} className="chcard" onClick={() => start(scope, total, exam, Math.max(5, Math.round(total * 60 / 57)))}>
              <span className="chn">{o.n}</span>
              <span className="cht">{o.title}</span>
              <span className="chm">{o.subs.length} sub-objectives · {total} questions</span>
              <span className="chs">{o.subs.map(s => s.id).join(' ')}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
