import { Fragment, useState, type KeyboardEvent, type ReactNode } from 'react'
import { neighbor, objectives, type OptionTable, type RefSection, type Sub } from '../data'
import { setConf, setStudied, type Progress } from '../store'
import { examplesHtml, examplesTailHtml, trapsHtml, visualsHtml } from '../panes'
import { Html } from './Html'
import { InlineCards } from './InlineCards'
import { InlineQuiz } from './InlineQuiz'

export interface ArticleProps {
  cur: boolean; hidden: boolean; closed: boolean; mode: 'focus' | 'all'
  onFold: () => void; go: (dir: 'prev' | 'next' | 'map') => void
}

function OptionBlock({ o }: { o: OptionTable }) {
  const [f, setF] = useState('')
  const q = f.trim().toLowerCase()
  return (
    <div className="optblock">
      <Html as="h4" html={o.title} />
      <input className="optfilter" type="search" placeholder="Filter these options" aria-label={'Filter ' + o.title} value={f} onChange={e => setF(e.target.value)} />
      <div className="tablewrap">
        <table className="optt">
          <thead><tr>{o.headers.map((h, i) => <Html as="th" key={i} html={h} />)}</tr></thead>
          <tbody>
            {o.rows.map((r, i) => (
              <tr key={i} className={q && !r.join(' ').toLowerCase().includes(q) ? 'nofit' : ''}>
                {r.map((c, j) => <Html as="td" key={j} html={c} />)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function SubNav({ go, domId }: { go: ArticleProps['go']; domId: string }) {
  const prev = neighbor(domId, -1), next = neighbor(domId, 1)
  return (
    <div className="subnav">
      {prev ? <button className="navcard prev" onClick={() => go('prev')}><small>&larr; Previous</small><span>{prev}</span></button> : <span />}
      {next ? <button className="navcard next" onClick={() => go('next')}><small>Next &rarr;</small><span>{next}</span></button> : <span />}
    </div>
  )
}

function Crumb({ go, label, pos }: { go: ArticleProps['go']; label: string; pos?: string }) {
  return (
    <nav className="crumb" aria-label="Breadcrumb">
      <button type="button" onClick={() => go('map')}>&larr; Study map</button>
      <span className="where">{label}</span>
      {pos && <span className="pos">{pos}</span>}
    </nav>
  )
}

function Fold({ id, title, onFold, expanded, children }: { id?: string; title: string; onFold: () => void; expanded: boolean; children?: ReactNode }) {
  return (
    <header className="subhead">
      <button type="button" className="fold" aria-expanded={expanded} onClick={onFold}>
        {id && <span className="sid">{id}</span>}
        <span className="tt">{title}</span>
        {children}
      </button>
    </header>
  )
}

export function SubArticle({ s, p, ...a }: { s: Sub; p: Progress } & ArticleProps) {
  const cf = p.conf(s.id), st = p.studied(s.id)
  const obj = objectives.find(o => o.n === s.obj)!
  const exPre = examplesHtml(s), exTail = examplesTailHtml(s)
  const opts = s.ext.options || []
  const exN = (s.ext.breakdowns || []).length + opts.length
  const panes = [
    { k: 'learn', label: 'Learn', n: 0, show: true },
    { k: 'ex', label: 'Examples', n: exN, show: !!(exPre.trim() || opts.length || exTail.trim()) },
    { k: 'vis', label: 'Visuals', n: s.diagrams.length + s.tables.length, show: s.diagrams.length + s.tables.length > 0 },
    { k: 'traps', label: 'Traps', n: s.tips.length, show: s.tips.length > 0 },
    { k: 'quiz', label: 'Quiz', n: s.questions.length, show: s.questions.length > 0 },
    { k: 'cards', label: 'Cards', n: s.cards.length, show: s.cards.length > 0 },
  ].filter(x => x.show)
  const [tab, setTab] = useState('learn')
  const [seen, setSeen] = useState<Set<string>>(new Set(['learn']))
  const pick = (k: string) => { setTab(k); setSeen(new Set(seen).add(k)) }
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1
    if (n < 0) return
    e.preventDefault()
    const t = panes[(n + panes.length) % panes.length]
    pick(t.k)
    requestAnimationFrame(() => document.getElementById(`t-${s.id}-${t.k}`)?.focus())
  }
  const vis = visualsHtml(s), traps = trapsHtml(s)
  const body: Record<string, ReactNode> = {
    learn: (
      <>
        <Html html={s.concept} />
        {s.terms.length > 0 && (
          <><h3>Key terms</h3>
            <dl className="terms">{s.terms.map((t, i) => <Fragment key={i}><dt>{t.term}</dt><Html as="dd" html={t.def} /></Fragment>)}</dl></>
        )}
        <h3>Official documentation</h3>
        <ul className="docs">{s.docs.map((d, i) => <li key={i}><a href={d.url} target="_blank" rel="noopener noreferrer">{d.title}</a></li>)}</ul>
        {s.gaps && <div className="callout warn"><b>Source gap:</b> {s.gaps}</div>}
      </>
    ),
    ex: (
      <>
        <Html html={exPre} />
        {opts.length > 0 && <><h3>All options</h3>{opts.map((o, i) => <OptionBlock key={i} o={o} />)}</>}
        <Html html={exTail} />
      </>
    ),
    vis: <Html html={vis} />,
    traps: <Html html={traps} />,
    quiz: seen.has('quiz') ? <div className="qpane"><InlineQuiz qs={s.questions} /></div> : null,
    cards: seen.has('cards') ? <div className="cpane"><InlineCards cs={s.cards} /></div> : null,
  }
  const cls = 'sub' + (a.cur ? ' cur' : '') + (a.closed ? ' closed' : '')
  return (
    <article className={cls} id={'s-' + s.id} hidden={a.hidden}>
      <Crumb go={a.go} label={`${obj.n}. ${obj.title}`} pos={`${obj.subs.findIndex(x => x.id === s.id) + 1} of ${obj.subs.length}`} />
      <Fold id={s.id} title={s.title} onFold={a.onFold} expanded={!a.closed}>
        {s.isNew && <span className="new">NEW IN 004</span>}
        <span className={'sdot dot ' + (cf || '')} aria-hidden="true" />
        <span className="stick" aria-label="studied">{st ? '✓' : ''}</span>
      </Fold>
      <div className="body">
        <div className="track">
          <label className="studied-chip"><input type="checkbox" className="studied" checked={st} onChange={e => setStudied(s.id, e.target.checked)} /><span>Studied</span></label>
          <fieldset className="conf"><legend>Confidence</legend>
            {([['r', 'Weak'], ['a', 'Shaky'], ['g', 'Solid']] as const).map(([k, lab]) => (
              <label key={k} className={k}><input type="radio" name={'c-' + s.id} value={k} checked={cf === k} onChange={() => setConf(s.id, k)} /><span>{lab}</span></label>
            ))}
          </fieldset>
          {cf && <button className="clr" type="button" onClick={() => setConf(s.id, undefined)}>Clear rating</button>}
        </div>
        <div className="tablist" role="tablist" aria-label={'Sections of ' + s.id}>
          {panes.map((t, i) => (
            <button key={t.k} role="tab" id={`t-${s.id}-${t.k}`} aria-controls={`p-${s.id}-${t.k}`} aria-selected={tab === t.k}
              tabIndex={tab === t.k ? 0 : -1} onClick={() => pick(t.k)} onKeyDown={e => onKey(e, i)}>
              {t.label}{t.n ? <> <i>{t.n}</i></> : null}
            </button>
          ))}
        </div>
        {panes.map(t => (
          <div key={t.k} className={'pane' + (tab === t.k ? ' on' : '')} role="tabpanel" id={`p-${s.id}-${t.k}`} aria-labelledby={`t-${s.id}-${t.k}`}>
            {body[t.k]}
          </div>
        ))}
        <SubNav go={a.go} domId={'s-' + s.id} />
      </div>
    </article>
  )
}

export function RefArticle({ r, ...a }: { r: RefSection } & ArticleProps) {
  const cls = 'sub ref' + (a.cur ? ' cur' : '') + (a.closed ? ' closed' : '')
  return (
    <article className={cls} id={r.id} hidden={a.hidden}>
      <Crumb go={a.go} label="Reference" />
      <Fold title={r.title} onFold={a.onFold} expanded={!a.closed} />
      <div className="body">
        <div className="pane on"><Html html={r.html} /></div>
        <SubNav go={a.go} domId={r.id} />
      </div>
    </article>
  )
}
