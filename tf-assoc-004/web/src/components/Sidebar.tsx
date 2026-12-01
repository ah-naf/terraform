import { useEffect, useState } from 'react'
import { allSubs, objectives, refSections, subById } from '../data'
import { goMap } from '../route'
import type { Progress, Conf } from '../store'

const cell = (p: Progress, id: string) => {
  const c: Conf | undefined = p.conf(id)
  return c || (p.studied(id) ? 's' : '')
}

type Group = number | 'ref' | null

export function Sidebar({ p, active, nomatch, onNav, open }: {
  p: Progress; active: string | null; nomatch: (domId: string) => boolean; onNav: () => void
  mode: 'focus' | 'all'; open: boolean
}) {
  const activeGroup: Group = !active ? null : active.startsWith('s-') ? (subById.get(active.slice(2))?.obj ?? null) : 'ref'
  const [openG, setOpenG] = useState<Group>(activeGroup)
  useEffect(() => { if (activeGroup !== null) setOpenG(activeGroup) }, [activeGroup])
  useEffect(() => {
    document.querySelector('.side a.active')?.scrollIntoView({ block: 'nearest' })
  }, [active, openG])
  const studiedAll = allSubs.filter(s => p.studied(s.id)).length

  return (
    <nav className="side" id="side" aria-label="Contents" data-open={open}>
      <a className="overview" href="#" onClick={e => { e.preventDefault(); goMap(); onNav() }}>
        <span className="l"><span>All objectives</span><small>{studiedAll}/{allSubs.length}</small></span>
        <span className="strip" aria-hidden="true">{allSubs.map(s => <i key={s.id} className={cell(p, s.id)} />)}</span>
      </a>
      {objectives.map(o => {
        const isOpen = openG === o.n
        const done = o.subs.filter(s => p.studied(s.id)).length
        return (
          <section key={o.n} className={'grp' + (isOpen ? ' open' : '')} data-obj={o.n}>
            <h4>
              <button type="button" aria-expanded={isOpen} aria-controls={'g-' + o.n} onClick={() => setOpenG(isOpen ? null : o.n)}>
                <span className="n">{o.n}</span><span className="t" title={o.title}>{o.title}</span><span className="c">{done}/{o.subs.length}</span>
                <span className="cells" aria-hidden="true">{o.subs.map(s => <i key={s.id} className={cell(p, s.id)} />)}</span>
              </button>
            </h4>
            <div className="body2" id={'g-' + o.n}>
              <ul inert={!isOpen}>
                {o.subs.map(s => {
                  const id = 's-' + s.id
                  return (
                    <li key={s.id}>
                      <a href={'#' + id} data-sub={s.id} title={s.title} className={(active === id ? 'active ' : '') + (nomatch(id) ? 'nomatch' : '')} aria-current={active === id ? 'location' : undefined} onClick={onNav}>
                        <span className={'dot ' + (p.conf(s.id) || '')} aria-hidden="true" />
                        <span className="sid">{s.id}</span>
                        <span className="tt2">{s.title}{s.isNew && <> <span className="new" style={{ fontSize: 9, padding: '1px 5px' }}>NEW</span></>}</span>
                        {p.studied(s.id) && <span className="ck" aria-label="studied">✓</span>}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          </section>
        )
      })}
      <section className={'grp' + (openG === 'ref' ? ' open' : '')}>
        <h4>
          <button type="button" aria-expanded={openG === 'ref'} aria-controls="g-ref" onClick={() => setOpenG(openG === 'ref' ? null : 'ref')}>
            <span className="n">+</span><span className="t">Reference</span><span className="c">{refSections.length}</span>
          </button>
        </h4>
        <div className="body2" id="g-ref">
          <ul inert={openG !== 'ref'}>
            {refSections.map(r => (
              <li key={r.id}>
                <a href={'#' + r.id} title={r.title} className={(active === r.id ? 'active ' : '') + (nomatch(r.id) ? 'nomatch' : '')} aria-current={active === r.id ? 'location' : undefined} onClick={onNav}>
                  <span className="sid">·</span><span className="tt2">{r.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <p className="keys"><kbd>/</kbd> search · <kbd>Ctrl K</kbd> jump · <kbd>K</kbd> known · <kbd>U</kbd> still learning</p>
    </nav>
  )
}
