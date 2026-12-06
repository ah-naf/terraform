import { useRef, useState, type RefObject } from 'react'
import { signIn, signOut, useCloud } from '../cloud'
import { allSubs, cards, questions } from '../data'
import { goMap, replaceHash } from '../route'
import { setTheme, type Progress } from '../store'

export type View = 'notes' | 'quiz' | 'cards' | 'history'
export const setView = (v: View) => replaceHash(v === 'notes' ? '' : v)

const LABEL = { off: 'Sign in to sync', connecting: 'Connecting', synced: 'Synced', saving: 'Saving', error: 'Sync error' } as const

const Svg = ({ children }: { children: React.ReactNode }) => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
const Cloud = () => <Svg><path d="M7 18a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 9.5a4.25 4.25 0 0 1-.5 8.5H7z" /></Svg>
const Sun = () => <Svg><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Svg>
const Moon = () => <Svg><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" /></Svg>
const Search = () => <Svg><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>

export function Header({ p, view, q, onQ, searchRef, navOpen, onBurger, onPalette }: {
  p: Progress; view: View; q: string; onQ: (v: string) => void
  searchRef: RefObject<HTMLInputElement | null>; navOpen: boolean; onBurger: () => void; onPalette: () => void
}) {
  const cloud = useCloud()
  const [sopen, setSopen] = useState(false)
  const barRef = useRef<HTMLElement>(null)
  const dark = p.theme ? p.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches

  const studied = allSubs.filter(s => p.studied(s.id)).length
  const answered = questions.filter(x => p.qres(x.id) !== undefined)
  const acc = answered.length ? Math.round(answered.filter(x => p.qres(x.id) === 1).length / answered.length * 100) : null
  const known = cards.filter(c => p.known(c.id)).length
  const counts: Record<View, string> = { notes: `${studied}/${allSubs.length}`, quiz: acc === null ? '' : acc + '%', cards: known ? `${known}/${cards.length}` : '', history: p.runs.length ? String(p.runs.length) : '' }

  const syncTitle = cloud.status === 'off' ? 'Sign in with Google to sync progress across browsers'
    : cloud.status === 'error' ? 'Sync error: ' + cloud.error + ' (click to sign out)'
    : `Signed in as ${cloud.email}. Click to sign out.`
  const onSync = () => {
    if (cloud.status === 'off') { signIn(); return }
    if (cloud.status === 'error') alert(cloud.error)
    if (confirm('Sign out of sync?')) signOut()
  }
  const TABS: [View, string][] = [['notes', 'Notes'], ['quiz', 'Quiz'], ['history', 'History'], ['cards', 'Flashcards']]
  const closeSearch = () => setSopen(false)

  return (
    <header ref={barRef} className={'top' + (sopen ? ' sopen' : '')}>
      <button className="burger" aria-label="Toggle navigation" aria-expanded={navOpen} aria-controls="side" onClick={onBurger}>☰</button>
      <a className="brand" href="#" aria-label="Terraform Associate 004, study map" onClick={e => { e.preventDefault(); goMap() }}>
        <span className="mark" aria-hidden="true">tf</span>
        <span className="name">Terraform Associate <small>004</small></span>
      </a>
      <nav className="tabs" aria-label="Sections">
        {TABS.map(([v, l]) => (
          <button key={v} aria-current={view === v} onClick={() => setView(v)}>{l}{counts[v] && <small>{counts[v]}</small>}</button>
        ))}
      </nav>
      <div className="right">
        <div className="search">
          <Search />
          <label className="sr" htmlFor="q">Search notes</label>
          <input id="q" ref={searchRef} type="search" placeholder="Search notes" autoComplete="off" value={q} onChange={e => onQ(e.target.value)}
            onBlur={() => { if (!q) closeSearch() }} />
          <kbd>/</kbd>
          <button type="button" className="icon-btn close" aria-label="Close search" onClick={() => { onQ(''); closeSearch() }}>✕</button>
        </div>
        <button className="icon-btn search-btn" aria-label="Search notes" onClick={() => { setSopen(true); setTimeout(() => searchRef.current?.focus(), 0) }}><Search /></button>
        <button className="jump-btn" onClick={onPalette} aria-label="Jump to a section"><span>Jump</span><kbd>Ctrl K</kbd></button>
        <button className="pill" data-s={cloud.status} onClick={onSync} title={syncTitle} aria-label={LABEL[cloud.status] + '. ' + syncTitle}>
          <Cloud /><span className="st" aria-hidden="true" /><span className="lbl">{LABEL[cloud.status]}</span>
        </button>
        <button className="icon-btn" id="theme" aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => setTheme(dark ? 'light' : 'dark')}>{dark ? <Sun /> : <Moon />}</button>
      </div>
    </header>
  )
}

export function BottomTabs({ view }: { view: View }) {
  const TABS: [View, string][] = [['notes', 'Notes'], ['quiz', 'Quiz'], ['history', 'History'], ['cards', 'Flashcards']]
  return (
    <nav className="bottomtabs" aria-label="Sections">
      {TABS.map(([v, l]) => <button key={v} aria-current={view === v} onClick={() => setView(v)}>{l}</button>)}
    </nav>
  )
}
