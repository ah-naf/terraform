import { useEffect } from 'react'
import { objectives, refSections } from '../data'
import type { Progress } from '../store'

export function Sidebar({ p, active, nomatch, onNav, mode, open }: {
  p: Progress; active: string | null; nomatch: (domId: string) => boolean; onNav: () => void
  mode: 'focus' | 'all'; open: boolean
}) {
  useEffect(() => {
    const a = document.querySelector<HTMLElement>('.side a.active')
    if (!a) return
    const d = a.closest('details'); if (d && !d.open) d.open = true
    if (mode !== 'all') return
    const sb = document.querySelector('.side') as HTMLElement
    const r = a.getBoundingClientRect(), sr = sb.getBoundingClientRect()
    if (r.top < sr.top + 40 || r.bottom > sr.bottom - 40) sb.scrollTop += r.top - sr.top - sr.height / 2
  }, [active, mode])
  return (
    <nav className={'side'} id="side" aria-label="Contents" data-open={open}>
      {objectives.map(o => (
        <details key={o.n} data-obj={o.n} open>
          <summary><span>{o.n}. {o.title}</span><span className="cnt">{o.subs.filter(s => p.studied(s.id)).length}/{o.subs.length}</span></summary>
          <ul>
            {o.subs.map(s => {
              const id = 's-' + s.id
              return (
                <li key={s.id}>
                  <a href={'#' + id} data-sub={s.id} className={(active === id ? 'active ' : '') + (nomatch(id) ? 'nomatch' : '')} onClick={onNav}>
                    <span className="sid">{s.id}</span>
                    <span>{s.title}{s.isNew && <> <span className="new" style={{ fontSize: 9, padding: '1px 5px' }}>NEW</span></>}</span>
                    <span className={'dot ' + (p.conf(s.id) || '')} aria-hidden="true" />
                  </a>
                </li>
              )
            })}
          </ul>
        </details>
      ))}
      <details open>
        <summary><span>Reference</span></summary>
        <ul>
          {refSections.map(r => (
            <li key={r.id}>
              <a href={'#' + r.id} className={(active === r.id ? 'active ' : '') + (nomatch(r.id) ? 'nomatch' : '')} onClick={onNav}>
                <span className="sid">·</span><span>{r.title}</span>
              </a>
            </li>
          ))}
        </ul>
      </details>
      <h5>Keys: / search · Ctrl K jump · K known · U learning</h5>
    </nav>
  )
}
