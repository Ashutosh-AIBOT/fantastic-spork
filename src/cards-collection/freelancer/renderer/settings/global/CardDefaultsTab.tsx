import React from 'react'
import { JOB_LAYOUT_OPTIONS, JOB_LAYOUTS, DEFAULT_JOB_LAYOUT, BASE_APP_PRESETS, type BaseAppLayoutKey } from '../../../../../shared/base-app-presets'
import { LAYOUT_OPTIONS } from './layout-options'
import { SessionAuditSection } from './SessionAuditSection'
import type { SettingsCtx } from './use-settings-state'

interface Section { id: string; icon: string; title: string; note: string; setting: 'baseAppLayout' | 'jobCardLayout'; options: ReadonlyArray<{ value: BaseAppLayoutKey; label: string }>; tabs: (k: BaseAppLayoutKey) => string[] }

/** One section per card type that can be created: its starting layout options (Option 0-4) and what each one opens. */
const SECTIONS: Section[] = [
  { id: 'freelance', icon: '💻', title: 'Freelancer Coding Project', note: 'Tabs a new Freelancer Coding Project card starts with, next to its Dashboard and Agent.', setting: 'baseAppLayout', options: LAYOUT_OPTIONS, tabs: (k) => BASE_APP_PRESETS[k].map((i) => `${i.icon ?? ''} ${i.name}`) },
  { id: 'job', icon: '📨', title: 'Auto Job Apply', note: 'Job portals a new Auto Job Apply card starts with, next to its Dashboard and Agent. Limits and schedules of each portal are in its own Control page.', setting: 'jobCardLayout', options: JOB_LAYOUT_OPTIONS, tabs: (k) => JOB_LAYOUTS[k].map((i) => `${i.icon ?? ''} ${i.name}`) }
]

/** Global Settings → Card Defaults: choose the starting layout for each kind of card. A change applies to every card of that kind at once. */
export function CardDefaultsTab({ c }: { c: SettingsCtx }): React.JSX.Element {
  const { settings, onChangeSettings } = c
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }} data-testid="card-defaults-tab">
      <header>
        <h3 style={{ margin: 0, fontSize: 16, color: 'var(--text)' }}>🃏 Card Defaults</h3>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>Pick the starting layout of each kind of card. Option 0 is the smallest, Option 4 a focused set. Other card types appear here when they are ready.</p>
      </header>
      {SECTIONS.map((s) => {
        const value = (settings[s.setting] ?? (s.setting === 'jobCardLayout' ? DEFAULT_JOB_LAYOUT : 'extended')) as BaseAppLayoutKey
        return (
          <section key={s.id} className="nk-section" style={{ padding: '16px 18px', border: '1px solid var(--border)', borderRadius: 12, background: 'var(--surface-1)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div><b style={{ color: 'var(--text)', fontSize: 15 }}>{s.icon} {s.title}</b><div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{s.note}</div></div>
            <select aria-label={`${s.title} layout`} value={value} onChange={(e) => onChangeSettings({ [s.setting]: e.target.value as BaseAppLayoutKey })} style={{ background: 'var(--surface-1)', color: 'var(--text)', border: '1px solid var(--border-strong)', borderRadius: 6, padding: '8px 12px', fontSize: 12 }}>
              {s.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }} aria-label={`${s.title} tabs`}>
              {['📊 Dashboard', '🤖 Agent', ...s.tabs(value)].map((t) => <span key={t} style={{ padding: '2px 10px', borderRadius: 999, fontSize: 11, background: 'color-mix(in srgb, var(--info) 14%, transparent)', color: 'var(--info)' }}>{t.trim()}</span>)}
            </div>
          </section>
        )
      })}
      <SessionAuditSection />
    </div>
  )
}
