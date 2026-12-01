import { useEffect, useMemo, useRef, useState } from 'react'
import { objectives, refSections } from '../data'
import { goMap, goTo } from '../route'
import type { Progress } from '../store'

interface Entry { key: string; tag: string; label: string; hash: string; text: string }

const base: Entry[] = [
  { key: 'quiz', tag: 'Quiz', label: 'Open the quiz', hash: 'quiz', text: 'quiz exam mock practice' },
  { key: 'cards', tag: 'Cards', label: 'Open flashcards', hash: 'cards', text: 'flashcards cards deck' },
  { key: 'map', tag: 'Map', label: 'Back to the study map', hash: '', text: 'map home overview' },
]

export function Palette({ p, onClose }: { p: Progress; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const entries = useMemo<Entry[]>(() => [
    ...base,
    ...objectives.flatMap(o => o.subs.map(s => ({
      key: s.id, tag: s.id, label: s.title, hash: 's-' + s.id, text: `${s.id} ${s.title} ${o.title}`.toLowerCase(),
    }))),
    ...refSections.map(r => ({ key: r.id, tag: 'Ref', label: r.title, hash: r.id, text: r.title.toLowerCase() })),
  ], [])
  const shown = useMemo(() => {
    const toks = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
    return entries.filter(e => toks.every(t => e.text.includes(t)))
  }, [q, entries])
  useEffect(() => { setSel(0) }, [q])
  useEffect(() => { list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }) }, [sel])
  const go = (e: Entry | undefined) => { if (!e) return; onClose(); if (e.hash) goTo(e.hash); else goMap() }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel(Math.min(shown.length - 1, sel + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(Math.max(0, sel - 1)) }
    else if (e.key === 'Enter') { e.preventDefault(); go(shown[sel]) }
    else if (e.key === 'Escape') { e.preventDefault(); onClose() }
  }
  return (
    <div className="palbg" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="pal" role="dialog" aria-modal="true" aria-label="Jump to a section">
        <input autoFocus value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKey} placeholder="Jump to a sub-objective, e.g. 3b or state lock"
          role="combobox" aria-expanded="true" aria-controls="pal-list" aria-activedescendant={shown[sel] ? 'pal-' + shown[sel].key : undefined} />
        {shown.length ? (
          <ul id="pal-list" role="listbox" ref={list}>
            {shown.map((e, i) => (
              <li key={e.key} role="presentation">
                <button id={'pal-' + e.key} role="option" tabIndex={-1} aria-selected={i === sel} onMouseMove={() => setSel(i)} onClick={() => go(e)}>
                  <span className="sid">{e.tag}</span><span>{e.label}</span>
                  {p.studied(e.key) && <span aria-label="studied" style={{ marginLeft: 'auto' }}>✓</span>}
                </button>
              </li>
            ))}
          </ul>
        ) : <div className="empty">Nothing matches. Try a sub-objective number like 4c, or a word from its title.</div>}
        <div className="foot"><kbd>↑</kbd> <kbd>↓</kbd> choose, <kbd>Enter</kbd> open, <kbd>Esc</kbd> close</div>
      </div>
    </div>
  )
}
