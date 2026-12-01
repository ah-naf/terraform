// Firebase sync: Google sign-in + one Firestore doc per user (tf004_progress/<uid>).
import { useSyncExternalStore } from 'react'
import { initializeApp } from 'firebase/app'
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut as fbSignOut } from 'firebase/auth'
import { doc, getFirestore, onSnapshot, runTransaction, type DocumentData } from 'firebase/firestore'
import { fromLegacy, getItems, mergeItems, mergeRemote, onLocalChange, type Items } from './store'

const app = initializeApp({
  apiKey: 'AIzaSyCIzuDY0rlojftNh392OG9Qh0B5dgJj6AQ',
  authDomain: 'blocker-13726.firebaseapp.com',
  projectId: 'blocker-13726',
  storageBucket: 'blocker-13726.firebasestorage.app',
  messagingSenderId: '931111315546',
  appId: '1:931111315546:web:f894d9d19e104d88e75063',
})
const auth = getAuth(app)
const db = getFirestore(app)

export type CloudState = { status: 'off' | 'connecting' | 'synced' | 'saving' | 'error'; email: string; error: string }
let state: CloudState = { status: 'off', email: '', error: '' }
const subs = new Set<() => void>()
const set = (p: Partial<CloudState>) => { state = { ...state, ...p }; subs.forEach(f => f()) }
export const useCloud = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f) } }, () => state)

const parse = (d: DocumentData | undefined): Items => {
  if (!d) return {}
  if (d.items) return d.items as Items
  if (typeof d.json === 'string') { // written by the old single-file page
    try { return fromLegacy(JSON.parse(d.json), d.at || 0) } catch { return {} }
  }
  return {}
}

let uid: string | null = null
let unsub: (() => void) | null = null
let timer: ReturnType<typeof setTimeout> | undefined

const fail = (e: unknown) => { console.error(e); set({ status: 'error', error: e instanceof Error ? e.message : String(e) }) }

async function push() {
  if (!uid) return
  const ref = doc(db, 'tf004_progress', uid)
  set({ status: 'saving' })
  try {
    const merged = await runTransaction(db, async tx => {
      const m = mergeItems(parse((await tx.get(ref)).data()), getItems())
      tx.set(ref, { items: m, at: Date.now() })
      return m
    })
    mergeRemote(merged)
    set({ status: 'synced', error: '' })
  } catch (e) { fail(e) }
}
function schedulePush() { clearTimeout(timer); timer = setTimeout(push, 800) }

onLocalChange(schedulePush)

onAuthStateChanged(auth, u => {
  unsub?.(); unsub = null; uid = u ? u.uid : null
  if (!u) { set({ status: 'off', email: '', error: '' }); return }
  set({ status: 'connecting', email: u.email || '', error: '' })
  unsub = onSnapshot(doc(db, 'tf004_progress', u.uid), snap => {
    if (mergeRemote(parse(snap.data()))) schedulePush()
    else if (state.status !== 'saving') set({ status: 'synced', error: '' })
  }, fail)
})

export const signIn = () => signInWithPopup(auth, new GoogleAuthProvider()).catch(e => alert(e.message))
export const signOut = () => fbSignOut(auth)
