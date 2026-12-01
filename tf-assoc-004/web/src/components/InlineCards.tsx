import { useState } from 'react'
import type { Card } from '../data'
import { setKnown, useProgress } from '../store'
import { Html } from './Html'

export function InlineCards({ cs }: { cs: Card[] }) {
  const p = useProgress()
  const [i, setI] = useState(0)
  const [flip, setFlip] = useState(false)
  const c = cs[i]
  const mv = (d: number) => { setI(Math.min(cs.length - 1, Math.max(0, i + d))); setFlip(false) }
  return (
    <div className="cp">
      <div className="qhead">
        <span>Card {i + 1} of {cs.length}{p.known(c.id) ? ' · known' : ''}</span>
        <span>{cs.filter(x => p.known(x.id)).length} known</span>
      </div>
      <div className="card">
        <button type="button" aria-label="Flip card" onClick={() => setFlip(!flip)}>
          <div key={flip ? 'b' : 'f'} className={'face' + (flip ? ' back' : '')}><Html html={flip ? c.back : c.front} as="span" /></div>
          <small>{flip ? 'Showing answer. Click for prompt' : 'Click to reveal the answer'}</small>
        </button>
      </div>
      <div className="qnav">
        <button className="btn" disabled={!i} onClick={() => mv(-1)}>Back</button>
        <button className="btn" onClick={() => { setKnown(c.id, false); mv(1) }}>Still learning</button>
        <button className="btn primary" onClick={() => { setKnown(c.id, true); mv(1) }}>Known</button>
        <button className="btn" disabled={i >= cs.length - 1} onClick={() => mv(1)}>Skip</button>
      </div>
    </div>
  )
}
