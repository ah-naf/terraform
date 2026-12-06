import { Fragment, useCallback, useDeferredValue, useEffect, useRef, useState } from 'react'
import { objectives, order, refSections } from './data'
import { goMap, goTo, replaceHash, useHash } from './route'
import { resetProgress, setMode, useProgress } from './store'
import { BottomTabs, Header, type View } from './components/Header'
import { Sidebar } from './components/Sidebar'
import { Hero } from './components/Hero'
import { RefArticle, SubArticle, type ArticleProps } from './components/SubArticle'
import { QuizView } from './components/QuizView'
import { CardsView } from './components/CardsView'
import { HistoryView } from './components/HistoryView'
import { Palette } from './components/Palette'

const orderSet = new Set(order)
const texts = new Map<string, string>([
  ...objectives.flatMap(o => o.subs.map(s => ['s-' + s.id, s.text] as const)),
  ...refSections.map(r => [r.id, r.text] as const),
])
const isField = (t: EventTarget | null) => /input|select|textarea/i.test((t as HTMLElement | null)?.tagName || '')

/** remove old search highlights, then wrap hits inside visible sections */
function highlight(needle: string) {
  document.querySelectorAll('main mark.hit').forEach(m => {
    const par = m.parentNode as Node
    par.replaceChild(document.createTextNode(m.textContent || ''), m); par.normalize()
  })
  if (!needle) return
  document.querySelectorAll('main .sub:not([hidden]) .html').forEach(root => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n => (n.parentElement?.closest('script,style,svg,button') || !(n.nodeValue || '').toLowerCase().includes(needle))
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    })
    const nodes: Text[] = []
    while (w.nextNode()) nodes.push(w.currentNode as Text)
    nodes.slice(0, 400).forEach(n => {
      const v = n.nodeValue || '', lo = v.toLowerCase()
      let i = 0, j: number
      const frag = document.createDocumentFragment()
      while ((j = lo.indexOf(needle, i)) > -1) {
        frag.appendChild(document.createTextNode(v.slice(i, j)))
        const m = document.createElement('mark'); m.className = 'hit'; m.textContent = v.slice(j, j + needle.length)
        frag.appendChild(m); i = j + needle.length
      }
      frag.appendChild(document.createTextNode(v.slice(i)))
      n.parentNode!.replaceChild(frag, n)
    })
  })
}

export default function App() {
  const p = useProgress()
  const hash = useHash()
  const [q, setQ] = useState('')
  const dq = useDeferredValue(q)
  const [navOpen, setNavOpen] = useState(false)
  const [closed, setClosed] = useState<Set<string>>(new Set())
  const [spy, setSpy] = useState<string | null>(null)
  const [pal, setPal] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  const view: View = hash === 'quiz' || hash === 'cards' || hash === 'history' ? hash : 'notes'
  const curId = orderSet.has(hash) ? hash : null
  const focus = p.mode === 'focus'
  const needle = dq.trim().toLowerCase()
  const searching = needle.length >= 2
  const matches = useCallback((id: string) => !searching || (texts.get(id) || '').includes(needle), [searching, needle])
  const nHit = searching ? order.filter(matches).length : order.length
  const active = focus ? curId : spy

  const go = useCallback((id: string, dir: 'prev' | 'next' | 'map') => {
    if (dir === 'map') { goMap(); return }
    const t = order[order.indexOf(id) + (dir === 'next' ? 1 : -1)]
    if (t) goTo(t)
  }, [])

  /* theme + body state classes (the stylesheet keys off these) */
  useEffect(() => {
    const r = document.documentElement
    if (p.theme) r.setAttribute('data-theme', p.theme); else r.removeAttribute('data-theme')
  }, [p.theme])
  useEffect(() => {
    const c = document.body.classList
    c.toggle('mode-focus', focus); c.toggle('mode-all', !focus)
    c.toggle('view-sub', focus && !!curId); c.toggle('view-map', focus && !curId)
    c.toggle('searching', searching); c.toggle('nav-open', navOpen)
  }, [focus, curId, searching, navOpen])

  /* route changes: close drawer, open + scroll to target */
  useEffect(() => {
    setNavOpen(false)
    if (view !== 'notes') { window.scrollTo(0, 0); return }
    if (curId) setClosed(c => { if (!c.has(curId)) return c; const n = new Set(c); n.delete(curId); return n })
    if (focus && (curId || !hash)) { window.scrollTo(0, 0); return }
    if (!hash) return
    const t = setTimeout(() => document.getElementById(hash)?.scrollIntoView(), focus ? 20 : 30)
    return () => clearTimeout(t)
  }, [hash, focus, view, curId])

  /* search: highlight + jump to notes */
  useEffect(() => { highlight(searching ? needle : '') }, [needle, searching])
  const onQ = (v: string) => { setQ(v); if (v.trim().length >= 2 && view !== 'notes') replaceHash('') }

  /* scroll spy (all-notes mode) */
  useEffect(() => {
    if (focus || view !== 'notes' || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setSpy(e.target.id) }), { rootMargin: '-15% 0px -75% 0px' })
    document.querySelectorAll('main .sub').forEach(s => io.observe(s))
    return () => io.disconnect()
  }, [focus, view])

  /* keyboard */
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPal(v => !v); return }
      if (e.key === '/' && !isField(e.target)) { e.preventDefault(); searchRef.current?.focus(); searchRef.current?.select(); return }
      if (e.key === 'Escape') {
        if (e.target === searchRef.current) { setQ(''); searchRef.current?.blur() }
        setNavOpen(false); return
      }
      if (!focus || !curId || view !== 'notes' || isField(e.target) || e.altKey || e.ctrlKey || e.metaKey) return
      if ((e.target as HTMLElement).getAttribute('role') === 'tab') return
      if (e.key === 'ArrowRight') go(curId, 'next'); else if (e.key === 'ArrowLeft') go(curId, 'prev')
    }
    const r = () => { if (innerWidth > 980) setNavOpen(false) }
    addEventListener('keydown', h); addEventListener('resize', r)
    return () => { removeEventListener('keydown', h); removeEventListener('resize', r) }
  }, [focus, curId, view, go])

  const art = (id: string): ArticleProps => ({
    cur: curId === id, hidden: !matches(id), closed: !searching && closed.has(id), mode: p.mode,
    onFold: () => { if (!focus) setClosed(c => { const n = new Set(c); if (n.has(id)) n.delete(id); else n.add(id); return n }) },
    go: dir => go(id, dir),
  })
  const anyRef = refSections.some(r => matches(r.id))
  const nomatch = useCallback((id: string) => searching && !matches(id), [searching, matches])

  return (
    <>
      <Header p={p} view={view} q={q} onQ={onQ} searchRef={searchRef} navOpen={navOpen} onBurger={() => setNavOpen(!navOpen)} onPalette={() => setPal(true)} />
      <div className="scrim" id="scrim" hidden={!navOpen} onClick={() => setNavOpen(false)} />
      <Sidebar p={p} active={active} nomatch={nomatch} onNav={() => setNavOpen(false)} mode={p.mode} open={navOpen} />
      <BottomTabs view={view} />
      {pal && <Palette p={p} onClose={() => setPal(false)} />}
      <main>
        <div className="wrap">
          <section className={'view' + (view === 'notes' ? ' on' : '')} id="v-notes">
            {!searching && <Hero p={p} />}
            <div className="toolbar">
              <button className="btn" id="tomap" hidden={!curId || !focus} onClick={goMap}>&larr; Map</button>
              <div className="seg" role="group" aria-label="Reading mode">
                <button id="m-focus" aria-pressed={focus} onClick={() => setMode('focus')}>Focus</button>
                <button id="m-all" aria-pressed={!focus} onClick={() => setMode('all')}>All notes</button>
              </div>
              <button className="btn" id="expand" onClick={() => setClosed(new Set())}>Expand all</button>
              <button className="btn" id="collapse" onClick={() => setClosed(new Set(order))}>Collapse all</button>
              <button className="btn" id="reset" onClick={() => { if (confirm('Clear all progress, confidence ratings and flashcard marks?')) resetProgress() }}>Reset progress</button>
              <span className="status" id="status" aria-live="polite">{searching ? `${nHit} of ${order.length} sections match` : ''}</span>
            </div>
            <div className="nores" style={{ display: searching && nHit === 0 ? 'block' : 'none' }}>No section matches that search.</div>
            {objectives.map(o => (
              <Fragment key={o.n}>
                <h2 className="objhead" id={'o-' + o.n} hidden={!o.subs.some(s => matches('s-' + s.id))}><span>{o.n}</span>{o.title}</h2>
                {o.subs.map(s => <SubArticle key={s.id} s={s} p={p} {...art('s-' + s.id)} />)}
              </Fragment>
            ))}
            <h2 className="objhead" id="o-ref" hidden={!anyRef}><span>+</span>Reference</h2>
            {refSections.map(r => <RefArticle key={r.id} r={r} {...art(r.id)} />)}
          </section>
          <section className={'view' + (view === 'quiz' ? ' on' : '')} id="v-quiz"><QuizView p={p} active={view === 'quiz'} /></section>
          <section className={'view' + (view === 'cards' ? ' on' : '')} id="v-cards"><CardsView p={p} active={view === 'cards'} /></section>
          <section className={'view' + (view === 'history' ? ' on' : '')} id="v-history"><HistoryView p={p} active={view === 'history'} /></section>
        </div>
      </main>
    </>
  )
}
