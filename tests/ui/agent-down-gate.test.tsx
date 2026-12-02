// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { AgentDownGate, agentOfTab } from '../../src/renderer/src/components/cards/AgentDownGate'

const setEmbedVisible = vi.fn(); const reloadCardEmbed = vi.fn()
let up = false
beforeEach(() => {
  up = false; setEmbedVisible.mockReset(); reloadCardEmbed.mockReset()
  Object.assign(window, { api: { profiles: { setEmbedVisible, reloadCardEmbed }, collections: {
    agentUiStatus: vi.fn(async ({ agent }: { agent: string }) => ({ ok: true, value: { agent, up, installed: agent !== 'paperclip', url: 'http://127.0.0.1:9119/', how: agent === 'paperclip' ? 'npm install -g paperclipai@2026.1106.0' : 'hermes dashboard --host 127.0.0.1 --port 9119 --no-open' } })),
    agentUiStart: vi.fn(async () => ({ ok: true, value: 'Starting Hermes…' }))
  } } })
})
afterEach(cleanup)

describe('Hermes / Paperclip / OpenClaw tabs are never just blank', () => {
  it('only the five agent/code-server tabs', () => {
    expect(agentOfTab('c:preset:hermes')).toBe('hermes')
    expect(agentOfTab('c:preset:openfang')).toBe('openfang')
    expect(agentOfTab('c:preset:code-server')).toBe('code-server')
    expect(agentOfTab('c:preset:slack')).toBeNull()
    expect(agentOfTab(null)).toBeNull()
  })
  it('down: hides the empty page, says so, Start starts it', async () => {
    await act(async () => { render(<AgentDownGate tab="c:preset:hermes" />) })
    expect(setEmbedVisible).toHaveBeenLastCalledWith(false)
    expect(screen.getByTestId('agent-down-hermes').textContent).toMatch(/Hermes is not running/)
    await act(async () => { fireEvent.click(screen.getByTestId('agent-start-hermes')) })
    expect(screen.getByRole('status').textContent).toMatch(/Starting Hermes/)
  })
  it('Paperclip not installed: shows the pinned install command, no Start', async () => {
    await act(async () => { render(<AgentDownGate tab="c:preset:paperclip" />) })
    expect(screen.getByTestId('agent-down-paperclip').textContent).toMatch(/not installed.*paperclipai@2026\.1106\.0/)
    expect(screen.queryByTestId('agent-start-paperclip')).toBeNull()
  })
  it('up: nothing over the real page; it is shown', async () => {
    up = true
    await act(async () => { render(<AgentDownGate tab="c:preset:openclaw" />) })
    expect(screen.queryByTestId('agent-down-openclaw')).toBeNull()
    expect(setEmbedVisible).toHaveBeenLastCalledWith(true)
  })
  it('the gate sits on every place an agent tab is drawn, also inside a card (Profile Home)', () => {
    expect(readFileSync('src/cards-collection/freelancer/renderer/workspace-content/slackLinkBody.tsx', 'utf8')).toMatch(/<AgentDownGate tab=\{sel\} \/>/)
    expect(readFileSync('src/renderer/src/layout/AppViewRouter.tsx', 'utf8').match(/<AgentDownGate /g)?.length).toBe(2)
  })
})
