import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = 'src/All-Scrapping/suites-collection/full-control'
const REQUIRED = ['session', 'observability', 'control-page', 'logs', 'agent', 'permissions', 'health']
const KNOWN = [...REQUIRED, 'split']
const suites = readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
const manifest = (s: string): { provides: string[]; name: string } => JSON.parse(readFileSync(join(ROOT, s, 'suite.json'), 'utf8'))

describe('full-control suite surface', () => {
  it.each(suites)('%s provides every required item and nothing unknown', (s) => {
    const { provides } = manifest(s)
    for (const item of REQUIRED) expect(provides, `${s} must provide ${item}`).toContain(item)
    for (const item of provides) expect(KNOWN, `${s} provides unknown "${item}"`).toContain(item)
  })
  it.each(suites)('%s keeps its screens in its own folder (control page has a renderer door)', (s) => {
    expect(existsSync(join(ROOT, s, 'renderer', 'index.ts')), `${s}/renderer/index.ts`).toBe(true)
    expect(existsSync(join(ROOT, s, 'index.ts')), `${s}/index.ts`).toBe(true)
  })
  it('the sidebar draws every suite button only behind the power gate', () => {
    const dir = 'src/renderer/src/platforms/components/right-tab-action-sidebar'
    const tab = readFileSync(join(dir, 'RightTabActionSidebardiv2.tsx'), 'utf8')
    expect(tab).toContain('locked ? (')
    expect(tab.indexOf('locked ? (')).toBeLessThan(tab.indexOf('All APIs & Endpoints'))
    expect(readFileSync(join(dir, 'RightTabActionSidebarRightSidebarStickyFooter3.tsx'), 'utf8')).toContain('!locked')
    // the header shield is the tab's observability only when the suite is on; otherwise it opens the project one
    expect(readFileSync(join(dir, 'RightTabActionSidebardiv1.tsx'), 'utf8')).toContain("onOpenTabObservability && !locked")
  })
  it('the centre replaces suite data views with the locked panel when the power is off', () => {
    const body = readFileSync('src/cards-collection/freelancer/renderer/workspace-content/render-body.tsx', 'utf8')
    expect(body).toContain('isSuiteOn(project, suiteId)')
    expect(body).toContain('LockedSuiteBody')
  })
})
