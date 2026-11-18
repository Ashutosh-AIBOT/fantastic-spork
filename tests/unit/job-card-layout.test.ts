import { describe, expect, it } from 'vitest'
import { JOB_PORTAL_ITEMS, layoutItemsFor } from '../../src/shared/base-app-presets'

describe('Auto Job Apply card tabs', () => {
  it('has the eight chosen portals and no chat apps', () => {
    const ids = layoutItemsFor('extended', 'auto_job_apply').map((i) => i.id)
    expect(ids).toEqual(['naukri', 'linkedin', 'unstop', 'internshala', 'foundit', 'shine', 'timesjobs', 'instahyre'])
    expect(JOB_PORTAL_ITEMS.every((i) => i.type === 'link' && /^https:\/\//.test(i.url ?? ''))).toBe(true)
  })
  it('other cards keep the chosen layout', () => {
    expect(layoutItemsFor('standard', 'freelance').map((i) => i.id)).toEqual(['slack', 'teams', 'whatsapp'])
  })
})

describe('findPresetItem', () => {
  it('finds job portals and chat tabs by id', async () => {
    const { findPresetItem } = await import('../../src/shared/base-app-presets')
    expect(findPresetItem('naukri')?.url).toBe('https://www.naukri.com')
    expect(findPresetItem('claude')?.url).toBe('https://claude.ai')
    expect(findPresetItem('nope')).toBeUndefined()
  })
})
