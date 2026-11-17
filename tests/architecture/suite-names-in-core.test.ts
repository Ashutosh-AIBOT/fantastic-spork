import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SRC_ROOT, UPDATE_BASELINES, posixRel, readText, walk, writeJson } from './helpers/source-files'

/**
 * Core code should not name a suite. A new suite must work with no core edit, so every place that writes
 * 'slack', 'teams', 'whatsapp' or 'agentwork' as text in the core is counted here and may only go down.
 * The suite folders, the suite registry and the generated doors are allowed to name suites.
 * Lower it, then run `UPDATE_ARCH_BASELINE=1 npx vitest run tests/architecture`.
 */
const BASELINE_FILE = join(__dirname, 'suite-names-baseline.json')
const NAME = /['"`](slack|teams|whatsapp|agentwork)['"`]/g
const ALLOWED = [/^suites-collection\//, /^shared\/suites\//, /^shared\/collections\//, /^registry\.json$/]
/** Whole files that ARE a registry of platforms and so legitimately name them. One reason each. Add nothing else. */
const ALLOWED_FILES: Record<string, string> = {
  'shared/contracts/profiles/model.ts': 'AppId / APP_IDS and the per-app session status types are the list of platforms',
  'shared/platforms/platform-contract.ts': 'the platform contract defines the platform id type and its known ids',
  'main/platforms/registry.ts': 'the single backend registration file; holds the default fallback id for unknown platforms'
}
/** A line carrying this marker is a persisted-data key (stored in user files), so the id cannot be renamed. Max 15 in total. */
const PERSISTED_MARKER = 'suite-id: persisted'
const MAX_PERSISTED_MARKERS = 15
/**
 * Second counter: core files that import a suite folder by path (`.../suites-collection/full-control/<name>` at any depth).
 * The suite folders themselves and the generated doors (src/shared/collections) may do it; the core may only do it less.
 */
const IMPORTS_BASELINE_FILE = join(__dirname, 'suite-imports-baseline.json')
const SUITE_IMPORT = /['"`][^'"`\n]*suites-collection\/full-control\/[\w-]+[^'"`\n]*['"`]/g
const IMPORT_ALLOWED = [/^suites-collection\//, /^shared\/collections\//]

const SOURCES = walk(SRC_ROOT, (n) => /\.(ts|tsx)$/.test(n)).map((abs) => ({ rel: posixRel(abs).replace(/^src\//, ''), abs }))

function measureImports(): Record<string, number> {
  const out: Record<string, number> = {}
  for (const { rel, abs } of SOURCES) {
    if (IMPORT_ALLOWED.some((a) => a.test(rel))) continue
    const n = (readText(abs).match(SUITE_IMPORT) ?? []).length
    if (n > 0) out[rel] = n
  }
  return out
}

function countPersistedMarkers(): number {
  return SOURCES.filter(({ abs }) => readText(abs).includes(PERSISTED_MARKER)).reduce((sum, { abs }) => sum + readText(abs).split(PERSISTED_MARKER).length - 1, 0)
}

function measure(): Record<string, number> {
  const out: Record<string, number> = {}
  for (const { rel, abs } of SOURCES) {
    if (ALLOWED.some((a) => a.test(rel)) || rel in ALLOWED_FILES) continue
    const text = readText(abs).split('\n').filter((l) => !l.includes(PERSISTED_MARKER)).join('\n')
    const n = (text.match(NAME) ?? []).length
    if (n > 0) out[rel] = n
  }
  return out
}

describe('suite names in core code', () => {
  const current = measure()
  const imports = measureImports()
  if (UPDATE_BASELINES) {
    it('rewrites the suite-names and suite-imports baselines', () => {
      writeJson(BASELINE_FILE, current)
      writeJson(IMPORTS_BASELINE_FILE, imports)
      expect(Object.keys(current).length).toBeGreaterThanOrEqual(0)
    })
    return
  }
  const baseline = JSON.parse(readFileSync(BASELINE_FILE, 'utf8')) as Record<string, number>
  const importsBaseline = JSON.parse(readFileSync(IMPORTS_BASELINE_FILE, 'utf8')) as Record<string, number>
  const grewOver = (cur: Record<string, number>, base: Record<string, number>) =>
    Object.entries(cur).filter(([f, n]) => n > (base[f] ?? 0)).map(([f, n]) => `${f}: ${base[f] ?? 0} -> ${n}`)
  const slackOver = (cur: Record<string, number>, base: Record<string, number>) =>
    Object.entries(base).filter(([f, n]) => (cur[f] ?? 0) < n).map(([f]) => f)
  it('no file names a suite more often than before, and no new file names one', () => {
    expect(grewOver(current, baseline), 'Core code must not name a suite; use the suite surface instead').toEqual([])
  })
  it('the baseline is tight', () => {
    expect(slackOver(current, baseline), 'Lower the baseline: UPDATE_ARCH_BASELINE=1 npx vitest run tests/architecture').toEqual([])
  })
  it('no core file imports a suite folder by path more often than before', () => {
    expect(grewOver(imports, importsBaseline), 'Go through the suite surface or the generated doors, not a suite path').toEqual([])
  })
  it('the suite-imports baseline is tight', () => {
    expect(slackOver(imports, importsBaseline), 'Lower the baseline: UPDATE_ARCH_BASELINE=1 npx vitest run tests/architecture').toEqual([])
  })
  it(`at most ${MAX_PERSISTED_MARKERS} persisted-id markers exist`, () => {
    expect(countPersistedMarkers()).toBeLessThanOrEqual(MAX_PERSISTED_MARKERS)
  })
})
