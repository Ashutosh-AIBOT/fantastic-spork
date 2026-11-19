// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SUITE_SLOTS } from '../../../src/shared/collections'
import * as surfaces from '../../../src/All-Scrapping/suites-collection/surfaces'

const ROOT = join(__dirname, '../../../src/All-Scrapping/suites-collection/full-control')
const folders = readdirSync(ROOT).filter((d) => existsSync(join(ROOT, d, 'suite.json')))

type Surface = { suiteSurface?: { slots?: Record<string, unknown>; controlPage?: unknown } }
const door = surfaces as unknown as Record<string, Surface>

/** What suite.json declares for the six rail slots must be what the suite's screens door really exports. */
describe.each(folders)('%s declared slots match the surface', (folder) => {
  const json = JSON.parse(readFileSync(join(ROOT, folder, 'suite.json'), 'utf8')) as { modules?: Record<string, string>; slots?: Record<string, string> }
  const surface = door[folder]?.suiteSurface
  for (const slot of SUITE_SLOTS) {
    it(`slot ${slot}`, () => {
      const supplied = Boolean(json.modules?.[`slot.${slot}`])
      const exported = slot === 'controlPage' ? Boolean(surface?.controlPage) : Boolean(surface?.slots?.[slot])
      const generic = json.slots?.[slot] === 'generic'
      expect(supplied || generic, 'declared in modules or marked generic').toBe(true)
      expect(supplied, 'a declared module must be exported by the suite surface').toBe(exported)
    })
  }
})
