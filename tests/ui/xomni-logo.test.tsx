// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ChatMessageItem } from '../../src/cards-collection/freelancer/renderer/chat/chat-message-item'
import { XomniLogo } from '../../src/renderer/src/components/XomniLogo'

afterEach(cleanup)

describe('Xomni logo', () => {
  it('draws the same face at any size, with its own gradient ids for every copy', () => {
    const { container } = render(<><XomniLogo size={48} /><XomniLogo size={20} /></>)
    const logos = container.querySelectorAll('[data-testid="xomni-logo"]')
    expect(logos).toHaveLength(2); expect(logos[0].getAttribute('width')).toBe('48'); expect(logos[1].getAttribute('height')).toBe('20')
    const ids = [...container.querySelectorAll('linearGradient, radialGradient, path[id]')].map((e) => e.id); expect(new Set(ids).size).toBe(ids.length)
  })
  it('shows next to the messages of the project agent (Cosmic / Xomni) and not next to other agents', () => {
    const base = { id: 'm1', role: 'assistant' as const, content: 'hello', atIso: '2026-11-20T12:00:00.000Z' }
    const { rerender } = render(<ChatMessageItem message={{ ...base, authorName: 'Cosmic' } as never} index={0} platformName="Slack" copiedKey={null} onCopy={() => undefined} sources={[]} />)
    expect(screen.getByTestId('xomni-logo')).toBeTruthy(); expect(screen.getByText('Xomni')).toBeTruthy()
    rerender(<ChatMessageItem message={{ ...base, authorName: 'Slack Agent' } as never} index={0} platformName="Slack" copiedKey={null} onCopy={() => undefined} sources={[]} />)
    expect(screen.queryByTestId('xomni-logo')).toBeNull()
  })
})
