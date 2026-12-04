import { useCallback, useEffect, useState } from 'react'
import type { AnswerMode } from '../../../../shared/answer-modes'

export interface ModeState { mode: AnswerMode; budgetSec: number | null }
const FAST: ModeState = { mode: 'fast', budgetSec: null }
const keyOf = (scope: string, id: string): string => `cosmic:answer-mode:${scope}:${id}`
function read(scope: string, id: string): ModeState {
  try { const v = JSON.parse(localStorage.getItem(keyOf(scope, id)) ?? 'null') as Partial<ModeState> | null; if (v && ['fast', 'toolkit', 'deep', 'timeline'].includes(String(v.mode))) return { mode: v.mode as AnswerMode, budgetSec: typeof v.budgetSec === 'number' ? v.budgetSec : null } } catch { /* no storage: Fast */ }
  return FAST
}
const EVT = 'cosmic:answer-mode'
/** The answer mode chosen for one agent (card, profile, workspace, planet), kept in this browser per agent. */
export function useAnswerMode(scope: string, id: string): [ModeState, (next: Partial<ModeState>) => void] {
  const k = keyOf(scope, id)
  const [state, setState] = useState<ModeState>(() => read(scope, id))
  useEffect(() => {
    setState(read(scope, id))
    const onSync = (e: Event): void => {
      const d = (e as CustomEvent<{ k: string; merged: ModeState }>).detail
      if (d?.k === k) setState(d.merged)
    }
    window.addEventListener(EVT, onSync)
    return () => window.removeEventListener(EVT, onSync)
  }, [scope, id, k])
  const set = useCallback((next: Partial<ModeState>) => {
    setState((cur) => {
      const merged = { ...cur, ...next }
      try { localStorage.setItem(k, JSON.stringify(merged)) } catch { /* not saved */ }
      queueMicrotask(() => window.dispatchEvent(new CustomEvent(EVT, { detail: { k, merged } })))
      return merged
    })
  }, [k])
  return [state, set]
}

/** The app's AI mode (Cloud / Hybrid / Local), read again when `refreshKey` changes. */
export function useAiMode(refreshKey: number): 'cloud' | 'hybrid' | 'local' {
  const [m, setM] = useState<'cloud' | 'hybrid' | 'local'>('cloud')
  useEffect(() => { void window.api?.collections?.aiPoolView?.().then((r) => { if (r?.ok) setM(r.value.mode) }).catch(() => undefined) }, [refreshKey])
  return m
}
