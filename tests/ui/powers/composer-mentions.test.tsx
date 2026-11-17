// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import ComposerAutocompletePopover from '../../../src/cards-collection/freelancer/renderer/ComposerAutocompletePopover'
import { PLATFORM_MENTIONS, platformAllowed, visiblePlatformMentions } from '../../../src/cards-collection/freelancer/renderer/chat/composer-platforms'

afterEach(cleanup)
const on = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, { enabled: true, addedAt: 'x', status: 'added' as const }]))
const source = (platform: string, name: string): any => ({ id: `s-${platform}`, platform, workspaceName: name, enabled: true, role: 'client', channels: [] })
const labels = () => screen.queryAllByText(/^@/).map((n) => n.textContent)

describe('@ mentions follow the card powers', () => {
  it('an older card (no powers record) still offers all three platforms', () => {
    expect(visiblePlatformMentions(undefined).map((p) => p.plat)).toEqual(['slack', 'whatsapp', 'teams'])
    expect(visiblePlatformMentions(undefined)).toHaveLength(PLATFORM_MENTIONS.length)
  })
  it('a card with powers offers only the ones switched on; none when nothing is on', () => {
    expect(visiblePlatformMentions(on('whatsapp')).map((p) => p.plat)).toEqual(['whatsapp'])
    expect(visiblePlatformMentions({})).toEqual([])
    expect(visiblePlatformMentions({ slack: { enabled: false, addedAt: 'x', status: 'added' } })).toEqual([])
  })
  it('an account is offered only when its platform power is on', () => {
    expect(platformAllowed(on('slack'), 'Slack')).toBe(true)
    expect(platformAllowed(on('slack'), 'teams')).toBe(false)
    expect(platformAllowed(undefined, 'teams')).toBe(true)
    expect(platformAllowed({}, undefined)).toBe(false) // a source with no platform counts as slack
  })
  it('the popover lists the platform and account mentions of powers that are on, and hides the rest', () => {
    render(<ComposerAutocompletePopover trigger="@" query="" sources={[source('slack', 'Acme'), source('teams', 'Beta')]} powers={on('slack')} onSelect={() => undefined} onClose={() => undefined} />)
    expect(labels()).toContain('@slack'); expect(labels()).toContain('@Acme')
    expect(labels()).not.toContain('@teams'); expect(labels()).not.toContain('@whatsapp'); expect(labels()).not.toContain('@Beta')
  })
  it('without powers everything is offered as before', () => {
    render(<ComposerAutocompletePopover trigger="@" query="" sources={[source('teams', 'Beta')]} onSelect={() => undefined} onClose={() => undefined} />)
    for (const l of ['@slack', '@whatsapp', '@teams', '@Beta']) expect(labels()).toContain(l)
  })
  it('typing narrows the list inside the allowed powers only', () => {
    render(<ComposerAutocompletePopover trigger="@" query="wh" powers={on('slack')} onSelect={() => undefined} onClose={() => undefined} />)
    expect(labels()).toEqual([])
  })
})
