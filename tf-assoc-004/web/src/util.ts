import type { Progress } from './store'

export const L = 'ABCDEFGH'
export const shuffle = <T,>(a: T[]): T[] => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
export type Scope = 'all' | 'obj' | 'sub' | 'weak'
/** objs: chapter numbers (as strings) used when scope is 'obj' */
export interface ScopeSel { scope: Scope; objs: string[]; sub: string }
export function inScope(s: ScopeSel, p: Progress, x: { sub: string; obj: number }) {
  if (s.scope === 'obj') return s.objs.includes(String(x.obj))
  if (s.scope === 'sub') return x.sub === s.sub
  if (s.scope === 'weak') { const c = p.conf(x.sub); return c === 'r' || c === 'a' || (!c && !p.studied(x.sub)) }
  return true
}
export const typeLabel = (t: string) => (t === 'multi' ? 'multiple choice' : t === 'tf' ? 'true / false' : 'single choice')
export const sameSet = (a: number[], b: number[]) => a.slice().sort().join() === b.slice().sort().join()

/** true when the key belongs to the focused control (typing, or Enter/Space on a native button) */
export const keyBlocked = (e: KeyboardEvent, root?: Element | null) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return true
  const t = e.target as HTMLInputElement
  if (['SELECT', 'TEXTAREA'].includes(t.tagName)) return true
  if (t.tagName === 'BUTTON' || t.tagName === 'A') return (e.key === 'Enter' || e.key === ' ') && (!root || root.contains(t))
  return t.tagName === 'INPUT' && t.type !== 'radio' && t.type !== 'checkbox'
}
/** "a"-"e" or "1"-"5" -> option position, else -1 */
export const optionKey = (k: string) => { const i = 'abcde'.indexOf(k.toLowerCase()); return k.length === 1 ? (i >= 0 ? i : '12345'.indexOf(k)) : -1 }

