import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { currentDoors, renderDoor, renderDoors } from '../../scripts/gen-collections.mjs'
import { REPO_ROOT } from './helpers/source-files'

describe('generated door files', () => {
  it('the checked-in door files are exactly what the generator writes from registry.json', () => {
    for (const [file, content] of Object.entries(currentDoors())) {
      expect(readFileSync(join(REPO_ROOT, file), 'utf8'), `${file} is out of date: run node scripts/gen-collections.mjs`).toBe(content)
    }
  })
})

describe('renderDoor', () => {
  it('exports each folder under its camelCase name, sorted, so output never depends on registry order', () => {
    const a = renderDoor(['full-control/whatsapp', 'full-control/slack', 'website-scrapers/linkedin-jobs'], 'suites')
    expect(a).toContain("export * as linkedinJobs from './website-scrapers/linkedin-jobs'")
    expect(a.indexOf('slack')).toBeLessThan(a.indexOf('whatsapp'))
    expect(a.indexOf('whatsapp')).toBeLessThan(a.indexOf('linkedinJobs'))
    expect(renderDoor(['full-control/slack', 'full-control/whatsapp', 'website-scrapers/linkedin-jobs'], 'suites')).toBe(a)
  })
  it('refuses two folders that would get the same name', () => {
    expect(() => renderDoor(['full-control/slack', 'website-scrapers/slack'], 'suites')).toThrow(/both called "slack"/)
  })
  it('an empty list is still valid TypeScript', () => {
    expect(renderDoor([], 'cards')).toContain('export {}')
  })
})

describe('renderDoors', () => {
  const registry = { cards: ['freelancer', 'auto-job-apply'], suites: ['full-control/slack', 'full-control/teams'] }
  it('only folders that have an index.ts are exported', () => {
    const doors = renderDoors(registry, (p) => p === 'src/All-Scrapping/suites-collection/full-control/slack')
    expect(doors['src/All-Scrapping/suites-collection/index.ts']).toContain('export * as slack')
    expect(doors['src/All-Scrapping/suites-collection/index.ts']).not.toContain('teams')
    expect(doors['src/cards-collection/index.ts']).toContain('export {}')
  })
  it('adding a suite is one folder with an index.ts plus one line in the registry', () => {
    const doors = renderDoors({ ...registry, suites: [...registry.suites, 'website-scrapers/upwork'] }, () => true)
    expect(doors['src/All-Scrapping/suites-collection/index.ts']).toContain("export * as upwork from './website-scrapers/upwork'")
  })
  it('the screens door lists only suites whose renderer folder has an index.ts', () => {
    const doors = renderDoors(registry, (p) => p === 'src/All-Scrapping/suites-collection/full-control/slack/renderer')
    expect(doors['src/All-Scrapping/suites-collection/surfaces.ts']).toContain("export * as slack from './full-control/slack/renderer'")
    expect(doors['src/All-Scrapping/suites-collection/surfaces.ts']).not.toContain('teams')
  })
})
