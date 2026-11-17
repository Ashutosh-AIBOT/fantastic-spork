// Schedules & Scrape tab: Automated Scraper switch, interval, engine and Sync now.
import React from 'react'
import type { ControlActions, ControlState } from './types'

export const SchedulesTab: React.FC<{ s: ControlState; a: ControlActions }> = ({ s, a }) => {
  const { scheduleEnabled, intervalMinutes, scrapeEngine, savingSchedule, isSyncing } = s
  const { handleSaveSchedule, handleTriggerSync } = a
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Background Scraping Schedule */}
      <div style={{ background: '#0d1117', border: '1px solid #282e39', borderRadius: 8, padding: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={{ fontWeight: 650, color: '#f0f6fc' }}>Automated Scraper</span>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={scheduleEnabled}
              onChange={(e) => void handleSaveSchedule(e.target.checked, intervalMinutes, scrapeEngine)}
              disabled={savingSchedule}
            />
            <span style={{ fontSize: 11, color: scheduleEnabled ? '#3fb950' : '#8b949e' }}>
              {scheduleEnabled ? 'Enabled' : 'Disabled'}
            </span>
          </label>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 11 }}>
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#8b949e' }}>Polling Interval:</span>
            <select
              value={intervalMinutes}
              onChange={(e) => void handleSaveSchedule(scheduleEnabled, Number(e.target.value), scrapeEngine)}
              disabled={savingSchedule || !scheduleEnabled}
              style={{ background: '#161922', border: '1px solid #30363d', color: '#e6edf3', borderRadius: 4, padding: '3px 6px', fontSize: 11 }}
            >
              <option value={1}>Every 1 minute</option>
              <option value={5}>Every 5 minutes</option>
              <option value={15}>Every 15 minutes</option>
              <option value={30}>Every 30 minutes</option>
              <option value={60}>Every 1 hour</option>
              <option value={360}>Every 6 hours</option>
            </select>
          </label>

          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#8b949e' }}>Scrape Engine:</span>
            <select
              value={scrapeEngine}
              onChange={(e) => void handleSaveSchedule(scheduleEnabled, intervalMinutes, e.target.value as any)}
              disabled={savingSchedule}
              style={{ background: '#161922', border: '1px solid #30363d', color: '#e6edf3', borderRadius: 4, padding: '3px 6px', fontSize: 11 }}
            >
              <option value="direct_api">Direct API (Token)</option>
              <option value="browser">Browser Webview (Session)</option>
            </select>
          </label>
        </div>
      </div>

      {/* Sync Now button */}
      <button
        type="button"
        onClick={() => void handleTriggerSync()}
        disabled={isSyncing}
        style={{
          width: '100%',
          padding: '8px 14px',
          background: '#1f6feb',
          border: '1px solid #388bfd',
          borderRadius: 6,
          color: '#fff',
          fontSize: 12,
          fontWeight: 650,
          cursor: 'pointer'
        }}
      >
        {isSyncing ? 'Syncing Now...' : '⚡ Trigger Immediate Scrape'}
      </button>
    </div>
  )
}
