import { describe, expect, it } from 'vitest'
import {
  NO_POWERS_MESSAGE, anyPowerOn, isGated, isPowerOn, powerMissingMessage, powerRefusal, powerState, setPower, setPowerStatus
} from '../../../src/shared/powers'

const NOW = new Date('2026-11-17T10:00:00Z')

describe('legacy cards (no powers record) keep working', () => {
  it('are not gated, and every power counts as on', () => {
    expect(isGated(undefined)).toBe(false)
    expect(isPowerOn(undefined, 'slack')).toBe(true)
    expect(anyPowerOn(undefined)).toBe(true)
    expect(powerRefusal(undefined, 'slack', 'Slack')).toBeNull()
  })
})

describe('gated cards', () => {
  it('an empty record gates the card: nothing is on', () => {
    expect(isGated({})).toBe(true)
    expect(isPowerOn({}, 'slack')).toBe(false)
    expect(anyPowerOn({})).toBe(false)
    expect(powerState({}, 'slack')).toBe('not-added')
  })
  it('refuses with the no-powers message when nothing is on, and names the suite when others are', () => {
    expect(powerRefusal({}, 'slack', 'Slack')).toBe(NO_POWERS_MESSAGE)
    const p = setPower({}, 'whatsapp', true, NOW)
    expect(powerRefusal(p, 'slack', 'Slack')).toBe(powerMissingMessage('Slack'))
    expect(powerRefusal(p, 'whatsapp', 'WhatsApp')).toBeNull()
  })
  it('the messages tell the user where to add a power', () => {
    expect(NO_POWERS_MESSAGE).toContain('Add Power')
    expect(powerMissingMessage('Slack')).toBe('Power not added: Slack. Open Project settings, then Add Power.')
  })
})

describe('setPower and setPowerStatus', () => {
  it('turning on records when it was added; the input is untouched', () => {
    const before = {}
    const after = setPower(before, 'slack', true, NOW)
    expect(before).toEqual({})
    expect(after.slack).toEqual({ enabled: true, addedAt: NOW.toISOString(), status: 'added' })
    expect(powerState(after, 'slack')).toBe('added')
  })
  it('turning off keeps when it was first added, and turning on again keeps the status it had', () => {
    let p = setPower({}, 'slack', true, NOW)
    p = setPowerStatus(p, 'slack', 'connected')
    p = setPower(p, 'slack', false, new Date('2026-12-01T00:00:00Z'))
    expect(powerState(p, 'slack')).toBe('not-added')
    expect(p.slack.addedAt).toBe(NOW.toISOString())
    expect(setPower(p, 'slack', true, new Date()).slack.addedAt).toBe(NOW.toISOString())
  })
  it('records a status and a reason for a power that is on, and clears the reason later', () => {
    let p = setPower({}, 'slack', true, NOW)
    p = setPowerStatus(p, 'slack', 'error', 'Slack session expired')
    expect(powerState(p, 'slack')).toBe('error'); expect(p.slack.reason).toBe('Slack session expired')
    p = setPowerStatus(p, 'slack', 'connected')
    expect(powerState(p, 'slack')).toBe('connected'); expect(p.slack.reason).toBeUndefined()
  })
  it('ignores a status for a power that is off or unknown, and on a legacy card', () => {
    const off = setPower({}, 'slack', false, NOW)
    expect(setPowerStatus(off, 'slack', 'connected')).toBe(off)
    expect(setPowerStatus({}, 'teams', 'connected')).toEqual({})
    expect(setPowerStatus(undefined, 'slack', 'connected')).toEqual({})
  })
  it('turning a power on does not change other powers', () => {
    const p = setPower(setPower({}, 'slack', true, NOW), 'teams', true, NOW)
    expect(Object.keys(p).sort()).toEqual(['slack', 'teams'])
    expect(anyPowerOn(p)).toBe(true)
  })
})
