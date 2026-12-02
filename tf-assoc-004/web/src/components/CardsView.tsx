import { useEffect, useState } from 'react'
import { allSubs, cards, objectives, type Card } from '../data'
import { setKnown, type Progress } from '../store'
import { inScope, shuffle, type ScopeSel } from '../util'
import { Html } from './Html'
import { ScopePicker } from './ScopePicker'

export function CardsView({ p, active }: { p: Progress; active: boolean }) {
  const [sel, setSel] = useState<ScopeSel>({ scope: 'all', objs: [String(objectives[0].n)], sub: allSubs[0].id })
  const [hide, setHide] = useState(false)
  const [msg, setMsg] = useState('')
  const [deck, setDeck] = useState<Card[] | null>(null)
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)

  const start = () => {
    let d = cards.filter(x => (x.sub === 'ref' ? sel.scope === 'all' : inScope(sel, p, x)))
    if (hide) d = d.filter(x => !p.known(x.id))
    if (!d.length) { setMsg('No cards in this scope (or all marked known).'); return }
    setMsg(''); setDeck(shuffle(d.slice())); setI(0); setFlip(false)
  }
  const mark = (k: boolean) => { if (!deck) return; setKnown(deck[i].id, k); setI(i + 1); setFlip(false) }

  useEffect(() => {
    if (!deck || !active) return
    const h = (e: KeyboardEvent) => {
      if (/input|select|textarea/i.test((e.target as HTMLElement).tagName)) return
      if (e.key === ' ' && !['BUTTON', 'A'].includes((e.target as HTMLElement).tagName) && i < deck.length) { e.preventDefault(); setFlip(f => !f); return }
      if (e.key === 'k' && i < deck.length) mark(true)
      else if (e.key === 'u' && i < deck.length) mark(false)
      else if (e.key === 'ArrowLeft' && i > 0) { setI(i - 1); setFlip(false) }
      else if (e.key === 'ArrowRight' && i < deck.length) { setI(i + 1); setFlip(false) }
    }
    addEventListener('keydown', h)
    return () => removeEventListener('keydown', h)
  })

  const c = deck && deck[i]
  return (
    <>
      <div className="panel">
        <h2>Flashcards</h2>
        <div className="form">
          <ScopePicker sel={sel} set={setSel} allLabel="All cards (incl. command reference)" />
          <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" style={{ height: 'auto' }} checked={hide} onChange={e => setHide(e.target.checked)} /> Hide cards I know
          </label>
        </div>
        <button className="btn primary" onClick={start}>Start deck</button>
        <p role="alert" style={{ color: 'var(--bad)' }}>{msg}</p>
      </div>
      {deck && (
        <div>
          {!c ? (
            <div className="panel">
              <h2>Deck finished</h2>
              <p>{deck.filter(x => p.known(x.id)).length} of {deck.length} marked known.</p>
              <button className="btn primary" onClick={() => { setI(0); setFlip(false) }}>Restart deck</button>
            </div>
          ) : (
            <>
              <div className="qhead"><span>Card {i + 1} / {deck.length}</span><span>{c.sub === 'ref' ? 'reference' : c.sub}{p.known(c.id) ? ' · known' : ''}</span></div>
              <div className="card">
                <button id="fc-card" autoFocus aria-label={`Flip card. Showing ${flip ? 'answer' : 'prompt'}`} onClick={() => setFlip(!flip)}>
                  <div key={flip ? 'b' : 'f'} className={'face' + (flip ? ' back' : '')}><Html as="span" html={flip ? c.back : c.front} /></div>
                  <small>{flip ? 'Click to see prompt' : 'Click or press Space to flip'}</small>
                </button>
              </div>
              <div className="qnav" style={{ justifyContent: 'center' }}>
                <button className="btn" disabled={!i} onClick={() => { setI(i - 1); setFlip(false) }}>Back</button>
                <button className="btn" onClick={() => mark(false)}>Still learning (U)</button>
                <button className="btn primary" onClick={() => mark(true)}>Known (K)</button>
                <button className="btn" onClick={() => { setDeck(shuffle(deck.slice())); setI(0); setFlip(false) }}>Shuffle</button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  )
}
