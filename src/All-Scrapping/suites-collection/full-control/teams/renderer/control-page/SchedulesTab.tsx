// Schedules tab of the Teams control page: enable switch and the ingestion interval buttons.
import React from 'react'
import type { TeamsControlCtx } from './useControlModal'

export function SchedulesTab({ c }: { c: TeamsControlCtx }): React.JSX.Element {
  const { scheduleEnabled, intervalMinutes, savingSchedule, handleUpdateSchedule } = c
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>
          Automated Ingestion Schedule
        </h3>
        <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
          Set automatic sync frequency for Teams messages. Rapid polling checks for newly active discussions.
        </p>
      </div>

      <div style={{ background: 'var(--surface-2)', border: '1px solid var(--surface-2)', borderRadius: 8, padding: 18 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: 16 }}>
          <input
            type="checkbox"
            checked={scheduleEnabled}
            onChange={(e) => void handleUpdateSchedule(e.target.checked, intervalMinutes)}
            style={{ accentColor: 'var(--accent)' }}
          />
          <strong style={{ fontSize: 14 }}>Enable Automated Background Scraping</strong>
        </label>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Ingestion Interval:</span>
          {[0.333, 1, 5, 15, 60].map((interval) => (
            <button
              key={interval}
              type="button"
              onClick={() => void handleUpdateSchedule(scheduleEnabled, interval)}
              disabled={savingSchedule}
              style={{
                padding: '6px 12px',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 600,
                background: intervalMinutes === interval ? 'var(--accent)' : 'var(--surface-2)',
                color: intervalMinutes === interval ? 'var(--text)' : 'var(--text-secondary)',
                border: '1px solid var(--border-strong)',
                cursor: 'pointer'
              }}
            >
              {interval === 0.333 ? '20s (Rapid)' : `${interval}m`}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
