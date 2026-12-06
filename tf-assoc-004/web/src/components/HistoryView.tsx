import { useEffect, useState } from 'react'
import { questions, subById, type Question } from '../data'
import { queueQuiz } from '../launch'
import { clearHistory, deleteRun, type Progress, type RunRec } from '../store'
import { L } from '../util'
import { Html } from './Html'
import { setView } from './Header'

const qById = new Map(questions.map(q => [q.id, q]))
const when = (at: number) => new Date(at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })

/** answered questions of a quiz; older records only kept the wrong ids, so their picks are unknown */
const rowsOf = (r: RunRec) => r.items
  ? r.items.flatMap(x => { const q = qById.get(x.id); return q ? [{ q, a: x.a, ok: x.ok, known: true }] : [] })
  : r.wrong.flatMap(id => { const q = qById.get(id); return q ? [{ q, a: [] as number[], ok: false, known: false }] : [] })

export function HistoryView({ p, active }: { p: Progress; active: boolean }) {
  const [openAt, setOpenAt] = useState<number | null>(null)
  const [onlyWrong, setOnlyWrong] = useState(false)
  const run = p.runs.find(r => r.at === openAt)
  useEffect(() => { if (!active) setOpenAt(null) }, [active]) // back to the quiz list when you leave the tab

  if (!run) {
    return (
      <div className="hist">
        <div className="panel">
          <h2>Quiz history</h2>
          <p className="lede">Every quiz you finish or quit in the Quiz tab is saved here. Open one to see each question, what you selected and the correct answer.</p>
          {!p.runs.length && (
            <>
              <p className="hempty">No quizzes yet.</p>
              <button className="btn primary" onClick={() => setView('quiz')}>Start a quiz</button>
            </>
          )}
          <div className="hlist">
            {p.runs.map(r => {
              const done = r.items ? r.items.length : r.n
              const pct = Math.round(r.ok / Math.max(1, r.items ? r.items.length : r.n) * 100)
              return (
                <button key={r.at} className="hrun" onClick={() => { setOpenAt(r.at); setOnlyWrong(false); window.scrollTo(0, 0) }}>
                  <span className={'hscore ' + (pct >= 70 ? 'good' : 'bad')}>{r.ok}/{done}</span>
                  <span className="hq">{r.label}</span>
                  <span className="hkind">{r.exam ? 'exam' : 'practice'}</span>
                  <span className="hdate">{when(r.at)}{r.items && done < r.n ? ` · ${done} of ${r.n} answered` : ''}</span>
                </button>
              )
            })}
          </div>
          {p.runs.length > 0 && (
            <button className="btn" onClick={() => { if (confirm('Delete every saved quiz? This cannot be undone.')) clearHistory() }}>Clear all history</button>
          )}
        </div>
      </div>
    )
  }

  const rows = rowsOf(run)
  const shown = onlyWrong ? rows.filter(x => !x.ok) : rows
  const wrong = rows.filter(x => !x.ok)
  const answered = run.items ? run.items.length : run.n
  const pct = Math.round(run.ok / Math.max(1, answered) * 100)
  const opts = (q: Question, ix: number[]) => ix.map((x, k) => <span key={x}>{k > 0 && '; '}<b>{L[x]}.</b> <Html as="span" html={q.options[x]} /></span>)

  return (
    <div className="hist">
      <div className="panel">
        <button className="btn" onClick={() => setOpenAt(null)}>&larr; All quizzes</button>
        <h2 className="hh">{run.label}</h2>
        <p className="hmeta">{run.exam ? 'Exam' : 'Practice'} · {when(run.at)}{run.items && answered < run.n ? ` · ${answered} of ${run.n} answered` : ''}</p>
        <div className="hstats">
          <div><b className={pct >= 70 ? 'good' : 'bad'}>{pct}%</b><span>score</span></div>
          <div><b className="good">{run.ok}</b><span>right</span></div>
          <div><b className="bad">{answered - run.ok}</b><span>wrong</span></div>
        </div>
        <div className="hbar">
          <div className="seg" role="radiogroup" aria-label="Show">
            <button type="button" role="radio" aria-checked={!onlyWrong} aria-pressed={!onlyWrong} onClick={() => setOnlyWrong(false)}>All {rows.length}</button>
            <button type="button" role="radio" aria-checked={onlyWrong} aria-pressed={onlyWrong} onClick={() => setOnlyWrong(true)}>Wrong only {wrong.length}</button>
          </div>
          <button className="btn primary" disabled={!wrong.length} onClick={() => { queueQuiz(wrong.map(x => x.q.id), 'Retry: ' + run.label); setView('quiz') }}>
            Practice the {wrong.length} wrong
          </button>
          <button className="btn" onClick={() => { if (confirm('Delete this quiz from History?')) { deleteRun(run.at); setOpenAt(null) } }}>Delete this quiz</button>
        </div>
        {!run.items && <p className="hmeta">This quiz was saved before answers were recorded, so only the questions you missed are shown, without your selections.</p>}
      </div>

      <div className="panel">
        {!shown.length && <p className="hempty">{onlyWrong ? 'No wrong answers in this quiz.' : 'Nothing saved for this quiz.'}</p>}
        <div className="hlist">
          {shown.map(({ q, a, ok, known }) => {
            const sub = subById.get(q.sub)
            return (
              <div className={'hrow ' + (ok ? 'good' : 'bad')} key={q.id}>
                <div className="htop">
                  <span className="hnum">{rows.findIndex(x => x.q.id === q.id) + 1}.</span>
                  <a className="qtag" href={'#s-' + q.sub}>{q.sub}{sub ? ` · ${sub.title}` : ''}</a>
                  {q.scenario && <span className="qscen">scenario</span>}
                  <span className={'hres ' + (ok ? 'good' : 'bad')}>{ok ? 'Right' : 'Wrong'}</span>
                </div>
                <Html html={q.q} className="hqfull" />
                <p className={'hans ' + (ok ? 'good' : 'bad')}>
                  <span className="hlab">You selected</span>
                  <span>{known ? opts(q, a) : <i>not saved for this older quiz</i>}</span>
                </p>
                {!ok && <p className="hans good"><span className="hlab">Correct answer</span><span>{opts(q, q.answer)}</span></p>}
                <details className="hmore">
                  <summary>All options and explanation</summary>
                  <ul className="hopts">
                    {q.options.map((o, k) => {
                      const right = q.answer.includes(k), mine = a.includes(k)
                      return (
                        <li key={k} className={right ? 'right' : mine ? 'wrong' : ''}>
                          <b>{L[k]}.</b> <Html as="span" html={o} />
                          {right && <em> {known && !mine ? 'correct, you missed it' : 'correct'}</em>}{mine && <em> your pick</em>}
                        </li>
                      )
                    })}
                  </ul>
                  <p><Html as="span" html={q.explain} /> <a href={'#s-' + q.sub}>Open {q.sub} notes</a></p>
                </details>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
