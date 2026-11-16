import type { WebContentsView } from 'electron'
import { describe, expect, it } from 'vitest'
import {
  cardViewKey,
  resolveViewForApp,
  viewKey
} from '../../../src/main/profiles/view-resolver'

/**
 * Characterization of resolveViewForApp. With a project/profile scope the result is strict (#12):
 * never another card's or profile's view, and ids match exactly (proj-1 never matches proj-10).
 */
function fakeView(url: string, destroyed = false): WebContentsView {
  return {
    webContents: { isDestroyed: () => destroyed, getURL: () => url }
  } as unknown as WebContentsView
}

const SLACK = 'https://app.slack.com/client/T1'

describe('resolveViewForApp (current behaviour)', () => {
  it('prefers the active card embed when it matches app and project', () => {
    const embed = fakeView(SLACK)
    const profile = fakeView(SLACK)
    const views = new Map([
      [cardViewKey('proj-1', 'slack'), embed],
      [viewKey('prof-1', 'slack'), profile]
    ])
    expect(resolveViewForApp(views, cardViewKey('proj-1', 'slack'), 'slack', 'proj-1', 'prof-1')).toBe(embed)
  })

  it("uses the project's card view before the profile view", () => {
    const card = fakeView(SLACK)
    const profile = fakeView(SLACK)
    const views = new Map([
      [cardViewKey('proj-1', 'slack'), card],
      [viewKey('prof-1', 'slack'), profile]
    ])
    expect(resolveViewForApp(views, null, 'slack', 'proj-1', 'prof-1')).toBe(card)
  })

  it('uses the profile view when the card has none', () => {
    const profile = fakeView(SLACK)
    const views = new Map([[viewKey('prof-1', 'slack'), profile]])
    expect(resolveViewForApp(views, null, 'slack', 'proj-1', 'prof-1')).toBe(profile)
  })

  it('skips destroyed views', () => {
    const dead = fakeView(SLACK, true)
    const views = new Map([[cardViewKey('proj-1', 'slack'), dead]])
    expect(resolveViewForApp(views, null, 'slack', 'proj-1', 'prof-1')).toBeNull()
  })

  it('does not treat a Slack view as a Teams view', () => {
    const views = new Map([[viewKey('prof-1', 'slack'), fakeView(SLACK)]])
    // loaded-check fails for teams, and key matching only accepts ":teams" / "-teams"
    expect(resolveViewForApp(views, null, 'teams', undefined, 'prof-1')).toBeNull()
  })

  it('never returns ANOTHER card\'s view when this card has none', () => {
    const foreign = fakeView(SLACK)
    const views = new Map([[cardViewKey('other-card', 'slack'), foreign]])
    expect(resolveViewForApp(views, null, 'slack', 'proj-1', 'prof-1')).toBeNull()
  })

  it('never returns ANOTHER profile\'s view when nothing else matches', () => {
    const foreign = fakeView(SLACK)
    const views = new Map([[viewKey('other-profile', 'slack'), foreign]])
    expect(resolveViewForApp(views, null, 'slack', undefined, 'prof-1')).toBeNull()
  })

  it('unscoped calls may still find any loaded view for the app (legacy)', () => {
    const any = fakeView(SLACK)
    const views = new Map([[viewKey('some-profile', 'slack'), any]])
    expect(resolveViewForApp(views, null, 'slack')).toBe(any)
  })

  it('card embed key matches exactly: proj-1 never matches proj-10', () => {
    const other = fakeView(SLACK)
    const views = new Map([[cardViewKey('proj-10', 'slack'), other]])
    expect(resolveViewForApp(views, cardViewKey('proj-10', 'slack'), 'slack', 'proj-1', 'prof-1')).toBeNull()
  })

  it('falls back to a not-yet-loaded card view, then profile view (step 5)', () => {
    const card = fakeView('about:blank')
    const profile = fakeView('about:blank')
    const views = new Map([
      [cardViewKey('proj-1', 'slack'), card],
      [viewKey('prof-1', 'slack'), profile]
    ])
    expect(resolveViewForApp(views, null, 'slack', 'proj-1', 'prof-1')).toBe(card)
    const onlyProfile = new Map([[viewKey('prof-1', 'slack'), profile]])
    expect(resolveViewForApp(onlyProfile, null, 'slack', 'proj-1', 'prof-1')).toBe(profile)
  })
})
