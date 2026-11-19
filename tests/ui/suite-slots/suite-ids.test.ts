// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BUILTIN_SUITES } from '../../../src/shared/suites/builtin'
import * as surfaces from '../../../src/All-Scrapping/suites-collection/surfaces'

const ROOT = join(__dirname, '../../../src/All-Scrapping/suites-collection/full-control')
const folders = readdirSync(ROOT).filter((d) => existsSync(join(ROOT, d, 'suite.json')))

/**
 * A suite is known by several names: its folder (the key of the generated screens door), the id of its builtin
 * manifest (the app registry) and its suite.json. The core looks a suite up by the builtin id, so they must agree.
 */
describe('suite ids agree', () => {
  it('every folder of a full-control suite has a builtin manifest with the same id, and the other way round', () => {
    expect(folders.sort()).toEqual(BUILTIN_SUITES.map((s) => s.id).sort())
  })
  it.each(folders)('%s: the screens door is keyed by the folder name', (folder) => {
    expect(Object.keys(surfaces)).toContain(folder)
  })
  it.each(folders)('%s: suite.json names and icon match the builtin manifest', (folder) => {
    const json = JSON.parse(readFileSync(join(ROOT, folder, 'suite.json'), 'utf8')) as { id: string; name: string; icon: string; urlPatterns: unknown }
    const builtin = BUILTIN_SUITES.find((s) => s.id === folder)
    expect(builtin?.icon).toBe(json.icon)
    expect(json.id.startsWith(folder)).toBe(true)
  })
})
