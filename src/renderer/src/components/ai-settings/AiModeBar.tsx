import React, { useCallback, useEffect, useState } from 'react'
import { AI_MODES, type AiMode, type AiPoolView } from '../../../../shared/ai-pool'

const api = (): Window['api']['collections'] => window.api.collections

/** "NVIDIA · Account 2 · nvidia/model · 1.2 s" for the last answer. */
export function answeredByLine(v: AiPoolView | null): string {
  if (!v?.lastAnswer) return ''
  const s = v.lastAnswer.ms >= 1000 ? `${(v.lastAnswer.ms / 1000).toFixed(1)} s` : `${v.lastAnswer.ms} ms`
  return `Last answer: ${v.lastAnswer.by} · ${s}`
}

/**
 * The AI mode on the Xomni page (plan v4 §S): Cloud · Hybrid · Local next to the agents, with how much NVIDIA capacity
 * is ready and who answered last. Local is greyed out until the model is downloaded (Settings → AI → Local model).
 */
export function AiModeBar({ refreshKey = 0 }: { refreshKey?: number }): React.JSX.Element | null {
  const [v, setV] = useState<AiPoolView | null>(null)
  const load = useCallback(async () => { try { const r = await api().aiPoolView?.(); if (r?.ok) setV(r.value) } catch { /* settings not available */ } }, [])
  useEffect(() => { void load() }, [load, refreshKey])
  if (!v) return null
  const pick = (mode: AiMode): void => { void api().aiPoolSetMode({ mode }).then(() => load()) }
  return (
    <div data-testid="ai-mode-bar" style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', fontSize: 11, margin: '0 0 6px' }}>
      <span style={{ color: 'var(--text-muted)', fontSize: 10, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase' }}>AI:</span>
      {AI_MODES.map((m) => {
        const off = m.id === 'local' && !v.local
        const on = v.mode === m.id
        return (
          <button key={m.id} type="button" data-testid={`ai-mode-${m.id}`} aria-pressed={on} disabled={off} title={off ? 'Download the local model first: Settings → AI → Local model' : m.hint} onClick={() => pick(m.id)}
            style={{ border: on ? '1px solid var(--info)' : '1px solid var(--border)', borderRadius: 99, padding: '2px 9px', fontSize: 11, fontWeight: 700, background: on ? 'color-mix(in srgb, var(--info) 14%, transparent)' : 'var(--surface-2)', color: on ? 'var(--info)' : 'var(--text-muted)', opacity: off ? 0.45 : 1, cursor: off ? 'not-allowed' : 'pointer' }}>
            {on ? '✓ ' : ''}{m.label}
          </button>
        )
      })}
      <span data-testid="ai-mode-capacity" style={{ color: 'var(--text-muted)' }}>
        {v.stats.capacityRpm ? `${v.stats.capacityRpm}/min · ${v.stats.ready}/${v.keys.length} keys ready` : 'no NVIDIA key'}{v.local ? ` · local: ${v.local}` : ''}
      </span>
      {v.lastAnswer && <span data-testid="ai-answered-by" style={{ color: 'var(--text-muted)' }}>· {answeredByLine(v)}</span>}
    </div>
  )
}
