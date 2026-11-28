import React from 'react'
import type { SettingsCtx } from './use-settings-state'

export function ScrapingCard({ c }: { c: SettingsCtx }): React.JSX.Element {
  const { settings, onChangeSettings, globalConfig, setGlobalConfig } = c
  return (
      <div
        style={{
          background: 'var(--surface-1)',
          padding: '18px 20px',
          borderRadius: '10px',
          border: '1px solid color-mix(in srgb, var(--accent) 25%, transparent)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: '14px', color: 'var(--text)', fontWeight: 600 }}>
              🛡️ Project Card Scraping Settings
            </h4>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
              Privacy controls, DM reading permissions, and schedule cadence for project cards
            </span>
          </div>
          <span
            style={{
              fontSize: '10.5px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '6px',
              background: 'color-mix(in srgb, var(--danger) 15%, transparent)',
              color: 'var(--danger)',
              border: '1px solid color-mix(in srgb, var(--danger) 30%, transparent)'
            }}
          >
            Project Card Important Setting
          </span>
        </div>
  
        <label className="settings-row">
          <span>
            Allow Personal Direct Messages (DMs) Scraping
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Default is <strong>OFF</strong>. When off, 1-on-1 direct messages and private conversations are never scraped. Each project card can also override this setting.
            </span>
          </span>
          <input
            type="checkbox"
            checked={(globalConfig?.defaults?.allowDms ?? (settings.scrapePersonalDms ? 'on' : 'off')) === 'on'}
            onChange={(e) => {
              const isChecked = e.target.checked
              onChangeSettings({ scrapePersonalDms: isChecked })
              void window.api.dashboard.saveProjectDefaults({ allowDms: isChecked ? 'on' : 'off' })
                .then((cfg) => setGlobalConfig(cfg))
                .catch(console.error)
            }}
          />
        </label>
  
        <label className="settings-row">
          <span>
            Default Scheduled Scraping Interval
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Frequency of automatic background delta scrapes for cards
            </span>
          </span>
          <select
            value={globalConfig?.defaults?.intervalMinutes ?? 15}
            onChange={(e) => {
              const val = Number(e.target.value) as 1 | 5 | 15 | 30 | 60
              void window.api.dashboard.saveProjectDefaults({ intervalMinutes: val })
                .then((cfg) => setGlobalConfig(cfg))
                .catch(console.error)
            }}
          >
            <option value={1}>Every 1 minute (Fast testing)</option>
            <option value={5}>Every 5 minutes</option>
            <option value={15}>Every 15 minutes (Standard)</option>
            <option value={30}>Every 30 minutes</option>
            <option value={60}>Every 1 hour</option>
          </select>
        </label>
  
        <label className="settings-row">
          <span>
            Sleep &amp; Wake Catch-Up Safety Ceiling
            <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-muted)' }}>
              Maximum history depth backfilled after sleep (with 2-min safety overlap)
            </span>
          </span>
          <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--info)' }}>
            {globalConfig?.defaults?.catchUpCapDays ?? 7} Days
          </span>
        </label>
      </div>
  )
}
