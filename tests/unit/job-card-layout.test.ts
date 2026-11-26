import { describe, expect, it } from 'vitest'
import { DEFAULT_JOB_LAYOUT, JOB_LAYOUTS, JOB_LAYOUT_OPTIONS, JOB_PORTAL_ITEMS, findPresetItem, layoutItemsFor } from '../../src/shared/base-app-presets'
import { readFileSync } from 'node:fs'

const AI_SUFFIX = ['hermes', 'paperclip', 'openclaw']
const ids = (k: Parameters<typeof layoutItemsFor>[2]) => layoutItemsFor('extended', 'auto_job_apply', k).map((i) => i.id)
const portalIds = (k: Parameters<typeof layoutItemsFor>[2]) => ids(k).filter((id) => !AI_SUFFIX.includes(id))

describe('Auto Job Apply card options', () => {
  it('has five options like the Freelancer card, default Option 2 with all nine portals including Indeed', () => {
    expect(JOB_LAYOUT_OPTIONS.map((o) => o.value)).toEqual(['none', 'standard', 'extended', 'full', 'focus'])
    expect(DEFAULT_JOB_LAYOUT).toBe('extended')
    expect(portalIds(undefined)).toEqual(['naukri', 'linkedin', 'indeed', 'unstop', 'internshala', 'foundit', 'shine', 'timesjobs', 'instahyre'])
    expect(ids(undefined).slice(-3)).toEqual(AI_SUFFIX)
  })
  it('Option 0 is empty, 1 the top three, 3 adds AI tools, 4 is fresher focus', () => {
    expect(portalIds('none')).toEqual([]); expect(portalIds('standard')).toEqual(['naukri', 'linkedin', 'indeed'])
    expect(portalIds('full').slice(-2)).toEqual(['claude', 'chatgpt']); expect(portalIds('focus')).toEqual(['internshala', 'unstop', 'naukri', 'indeed'])
  })
  it('no chat apps on job cards; every portal is https; other cards keep the chosen layout', () => {
    for (const k of Object.keys(JOB_LAYOUTS) as Array<keyof typeof JOB_LAYOUTS>) expect(ids(k)).not.toContain('slack')
    expect(JOB_PORTAL_ITEMS.every((i) => i.type === 'link' && /^https:\/\//.test(i.url ?? ''))).toBe(true)
    expect(layoutItemsFor('standard', 'freelance').map((i) => i.id).filter((id) => !AI_SUFFIX.includes(id))).toEqual(['slack', 'teams', 'whatsapp'])
  })
  it('card.json presets match the five options', () => {
    const card = JSON.parse(readFileSync('src/cards-collection/auto-job-apply/card.json', 'utf8')) as { presets: Array<{ id: string; tabs: Array<{ id: string }> }>; defaultPreset: string }
    expect(card.presets.map((p) => p.id)).toEqual(['none', 'standard', 'extended', 'full', 'focus']); expect(card.defaultPreset).toBe('extended')
    for (const p of card.presets) expect(p.tabs.map((t) => t.id)).toEqual(portalIds(p.id as never))
  })
})

describe('findPresetItem', () => {
  it('finds job portals and chat tabs by id', () => {
    expect(findPresetItem('naukri')?.url).toBe('https://www.naukri.com'); expect(findPresetItem('indeed')?.url).toBe('https://in.indeed.com')
    expect(findPresetItem('claude')?.url).toBe('https://claude.ai'); expect(findPresetItem('nope')).toBeUndefined()
  })
})
