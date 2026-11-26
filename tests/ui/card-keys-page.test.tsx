// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CardCommonPage } from '../../src/renderer/src/components/smart-ai'
import { useCurrentCard } from '../../src/renderer/src/lib/activity/use-card-activity'
import { installFakeApi } from '../contract/fake-api'

const PATH = [{ level: 'L1', id: 'L1:the-void', name: 'The Void' }, { level: 'L6', id: 'L6:earth', name: 'Earth' }] as never[]
const view = { id: 'k1', label: 'OpenAI', service: 'api.openai.com', fingerprint: '…3456', addedAt: 'x', lastUsedAt: null, lastUsedBy: null, grants: [{ cardId: 'L6:earth', cardPath: PATH, includeChildren: true, agents: ['any'] }], approvedAgents: [], revealTo: [], inheritedFrom: null }
type Api = { collections: Record<string, unknown> }

beforeEach(() => {
  installFakeApi()
  const c = (window as unknown as { api: Api }).api.collections
  c.keysList = vi.fn(async () => ({ ok: true, value: [view] }))
  c.keysAdd = vi.fn(async () => ({ ok: true, value: view }))
  useCurrentCard.setState({ ctx: { cardId: 'L6:earth', level: 'L6', label: 'Earth', path: PATH } })
})
afterEach(cleanup)

describe('P16 Keys & access page', () => {
  it('saves a key granted to this card (and the cards inside it), then clears the typed value; the list shows only the last 4', async () => {
    render(<CardCommonPage tab="card-keys" />)
    fireEvent.change(screen.getByLabelText('Key name'), { target: { value: 'OpenAI' } })
    fireEvent.change(screen.getByLabelText('Key value'), { target: { value: 'sk-test-SUPERSECRET-123456' } })
    await act(async () => { fireEvent.click(screen.getByTestId('keys-add')) })
    const add = (window as unknown as { api: Api }).api.collections.keysAdd as ReturnType<typeof vi.fn>
    expect(add).toHaveBeenCalledWith(expect.objectContaining({ label: 'OpenAI', value: 'sk-test-SUPERSECRET-123456', grant: expect.objectContaining({ cardId: 'L6:earth', includeChildren: true }) }))
    expect((screen.getByLabelText('Key value') as HTMLInputElement).value).toBe('')
    expect((screen.getByLabelText('Key value') as HTMLInputElement).type).toBe('password')
    expect(screen.getByTestId('keys-list').textContent).toContain('…3456')
    expect(document.body.textContent).not.toContain('SUPERSECRET')
  })
})
