// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CardPassport } from '../../src/renderer/src/components/smart-ai'
import { agentsFromLog } from '../../src/renderer/src/components/smart-ai/card-common/CardPassport'
import { useCurrentCard } from '../../src/renderer/src/lib/activity/use-card-activity'
import { useSpecialCardUi } from '../../src/renderer/src/lib/special-card-ui'
import { installFakeApi } from '../contract/fake-api'

type Api = { collections: Record<string, unknown> }
const api = (): Api => (window as unknown as { api: Api }).api
const PATH = [{ level: 'L1', id: 'L1:the-void', name: 'The Void' }, { level: 'L6', id: 'L6:earth', name: 'Earth' }]

beforeEach(() => {
  installFakeApi()
  api().collections.activityCards = vi.fn(async () => ({ ok: true, value: [{ cardId: 'L6:earth', days: ['2026-11-20', '2026-11-27'], lastAt: 1, events: 9 }] }))
  api().collections.activityRead = vi.fn(async () => ({ ok: true, value: [{ t: 1, kind: 'log', detail: '[info] agent mcp:hermes · get_card · done' }, { t: 2, kind: 'log', detail: '[info] agent mcp:claude · read_card_logs · done' }] }))
  api().collections.keysList = vi.fn(async () => ({ ok: true, value: [{ id: 'k', label: 'OpenAI', fingerprint: '…3456' }] }))
  useCurrentCard.setState({ ctx: { cardId: 'L6:earth', level: 'L6', label: 'Earth', path: PATH as never } })
  useSpecialCardUi.setState({ activeKind: 'planet', activeTab: 'about' })
})
afterEach(cleanup)

describe('P17 card passport on About', () => {
  it('shows id, type, path, first seen, reach, agents that used it and keys by fingerprint only', async () => {
    render(<CardPassport />)
    await screen.findByText(/hermes/)
    const t = screen.getByTestId('card-passport').textContent!
    expect(t).toContain('Id: L6:earth')
    expect(t).toContain('Type: L6 · Celestial Body')
    expect(t).toContain('Path: The Void › Earth')
    expect(t).toContain('First seen: 2026-11-20')
    expect(t).toContain('Agents that used it: claude, hermes')
    expect(t).toContain('Keys it can use: OpenAI (…3456)')
  })
  it('only on About', () => {
    useSpecialCardUi.setState({ activeKind: 'planet', activeTab: 'dashboard' })
    render(<CardPassport />)
    expect(screen.queryByTestId('card-passport')).toBeNull()
  })
  it('reads agent names from the card log lines', () => {
    expect(agentsFromLog([{ detail: 'agent mcp:openclaw · x · done' }, { detail: 'nothing' }, { detail: 'agent mcp:openclaw · y · error' }] as never)).toEqual(['openclaw'])
  })
})
