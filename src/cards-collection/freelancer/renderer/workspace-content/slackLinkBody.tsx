import React from 'react'
import CardLiveWebEmbed from '../CardLiveWebEmbed'
import { findPresetItem } from '../../../../shared/base-app-presets'
import { SUITE_AGENT, websiteAgentFor } from '../../../../renderer/src/layout/suite-extras'
import { cardWebsite } from '../../../../renderer/src/lib/card-websites'
import { SuiteSplit } from '../../../../renderer/src/layout/SuiteSplit'
import { AgentDownGate } from '../../../../renderer/src/components/cards/AgentDownGate'

import type { ContentData } from './use-workspace-content'

/** Picks what the centre shows for the current selection. */


export function slackLinkBody(d: ContentData): React.ReactNode {
  const { project, sel, targetProfile } = d
  if (!sel) return null
  let body: React.ReactNode
    let url = 'https://google.com'
    let name = 'Web Tool'
    let icon = '🌐'
    let linkKey: string = sel

    if (sel.startsWith('c:preset:')) {
      const presetId = sel.replace('c:preset:', '')
      linkKey = presetId
      const site = presetId.startsWith('site:') ? cardWebsite(project.id, presetId.slice(5)) : undefined
      const presetItem = site ? { url: site.url, name: site.name, icon: '🌐' } : findPresetItem(presetId)
      url = presetItem?.url || 'https://google.com'
      name = presetItem?.name || presetId
      icon = presetItem?.icon || '🌐'
    } else {
      const linkId = sel.replace(/^c:(link|custom):/, '')
      linkKey = linkId
      const found = (targetProfile?.customLinks ?? []).find((l) => l.id === linkId)
      if (found) {
        url = found.url
        name = found.name
        icon = '🔗'
      }
    }

    const Agent = SUITE_AGENT[linkKey] ?? (project.cardType === 'domain_scraper' && linkKey.startsWith('site:') ? websiteAgentFor(linkKey.slice(5), name) : undefined) // every website of a Domain Scrapper card has its own agent
    const handleReload = () => {
      void window.api?.profiles?.reloadCardEmbed?.()
    }

    body = (
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', flex: '1 1 0%', minHeight: 0, background: 'var(--bg)' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 14px',
          background: 'var(--surface-1)',
          borderBottom: '1px solid var(--border)',
          fontSize: 12,
          color: 'var(--text)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 16 }}>{icon}</span>
            <span style={{ fontWeight: 650, color: 'var(--text)' }}>{name}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>· {url}</span>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 11,
              color: 'var(--success)',
              background: 'color-mix(in srgb, var(--success) 10%, transparent)',
              padding: '2px 7px',
              borderRadius: 12,
              fontWeight: 600
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)' }} />
              Web Tool
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              onClick={handleReload}
              style={{
                background: 'var(--border)',
                border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
                fontSize: 11,
                borderRadius: 6,
                padding: '3px 9px',
                cursor: 'pointer'
              }}
              title="Reload page"
            >
              Reload
            </button>
            <button
              type="button"
              onClick={() => window.open(url, '_blank')}
              style={{
                background: 'var(--border)',
                border: '1px solid var(--border)',
                color: 'var(--text-secondary)',
                fontSize: 11,
                borderRadius: 6,
                padding: '3px 9px',
                cursor: 'pointer'
              }}
              title="Open in external browser"
            >
              Open in Browser ↗
            </button>
          </div>
        </div>
        <SuiteSplit mode={d.splitMode} ratio={d.splitRatio} onRatio={d.setSplitRatio} agent={Agent ? <Agent projectId={project.id} /> : null}
          embed={<div style={{ flex: '1 1 0%', minHeight: 0, height: '100%', width: '100%', position: 'relative' }}><CardLiveWebEmbed projectId={project.id} profileId={targetProfile?.id} linkId={linkKey} url={url} hidden={Boolean(Agent) && d.splitMode === 'agent'} /><AgentDownGate tab={sel} /></div>} />
      </div>
    )
  return body
}
