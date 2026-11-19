import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '../../../src/All-Scrapping/suites-collection/full-control')

/** `suite.json` may list its parts as `modules`: name -> path inside the suite. Every listed path must exist. */
describe('suite.json modules', () => {
  for (const id of readdirSync(ROOT).filter((d) => existsSync(join(ROOT, d, 'suite.json')))) {
    const manifest = JSON.parse(readFileSync(join(ROOT, id, 'suite.json'), 'utf8')) as { modules?: Record<string, string> }
    for (const [name, rel] of Object.entries(manifest.modules ?? {})) {
      it(`${id}: module "${name}" exists at ${rel}`, () => expect(existsSync(join(ROOT, id, rel))).toBe(true))
    }
  }
})
