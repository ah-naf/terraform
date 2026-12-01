import { useMemo, type ElementType } from 'react'
import { copyFromClick, enhance } from '../highlight'

/** Renders trusted content HTML (from content/*.json) with code highlighting + copy buttons. */
export function Html({ html, as: Tag = 'div', className = '' }: { html: string; as?: ElementType; className?: string }) {
  const out = useMemo(() => enhance(html), [html])
  return <Tag className={('html ' + className).trim()} onClick={copyFromClick} dangerouslySetInnerHTML={{ __html: out }} />
}
