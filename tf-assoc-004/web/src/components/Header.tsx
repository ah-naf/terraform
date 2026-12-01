import type { RefObject } from 'react'
import { signIn, signOut, useCloud } from '../cloud'
import { replaceHash } from '../route'
import { setTheme, type Progress } from '../store'

export type View = 'notes' | 'quiz' | 'cards'
const TABS: [View, string][] = [['notes', 'Notes'], ['quiz', 'Quiz'], ['cards', 'Flashcards']]
export const setView = (v: View) => replaceHash(v === 'notes' ? '' : v)

const ICON = { off: '☁', connecting: '☁…', synced: '☁✓', saving: '☁↑', error: '☁⚠' } as const

export function Header({ p, view, q, onQ, searchRef, navOpen, onBurger }: {
  p: Progress; view: View; q: string; onQ: (v: string) => void
  searchRef: RefObject<HTMLInputElement | null>; navOpen: boolean; onBurger: () => void
}) {
  const cloud = useCloud()
  const dark = p.theme ? p.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches
  const syncTitle = cloud.status === 'off' ? 'Sign in to sync progress'
    : cloud.status === 'error' ? 'Sync error: ' + cloud.error
    : `Synced as ${cloud.email} (click to sign out)`
  const onSync = () => {
    if (cloud.status === 'off') { signIn(); return }
    if (cloud.status === 'error') alert(cloud.error)
    if (confirm('Sign out of sync?')) signOut()
  }
  return (
    <header className="top">
      <button className="burger" aria-label="Toggle navigation" aria-expanded={navOpen} aria-controls="side" onClick={onBurger}>☰</button>
      <div className="brand">Terraform <b>004</b><span className="long"> study guide</span></div>
      <nav className="tabs" aria-label="Modes">
        {TABS.map(([v, l]) => <button key={v} aria-current={view === v} onClick={() => setView(v)}>{l}</button>)}
      </nav>
      <div className="search">
        <label className="sr" htmlFor="q">Search notes</label>
        <input id="q" ref={searchRef} type="search" placeholder="Search" autoComplete="off" value={q} onChange={e => onQ(e.target.value)} />
        <kbd>/</kbd>
      </div>
      <button className="icon-btn" id="sync" aria-label={syncTitle} title={syncTitle} onClick={onSync}>{ICON[cloud.status]}</button>
      <button className="icon-btn" id="theme" aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => setTheme(dark ? 'light' : 'dark')}>{dark ? '☀' : '☾'}</button>
    </header>
  )
}

export function BottomTabs({ view }: { view: View }) {
  return (
    <nav className="bottomtabs" aria-label="Modes">
      {TABS.map(([v, l]) => <button key={v} aria-current={view === v} onClick={() => setView(v)}>{l}</button>)}
    </nav>
  )
}
