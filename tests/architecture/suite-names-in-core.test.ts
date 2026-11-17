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

function measure(): Record<string, number> {
  const out: Record<string, number> = {}
  for (const abs of walk(SRC_ROOT, (n) => /\.(ts|tsx)$/.test(n))) {
    const rel = posixRel(abs).replace(/^src\//, '')
    if (ALLOWED.some((a) => a.test(rel))) continue
    const n = (readText(abs).match(NAME) ?? []).length
    if (n > 0) out[rel] = n
  }
  return out
}

describe('suite names in core code', () => {
  const current = measure()
  if (UPDATE_BASELINES) {
    it('rewrites the suite-names baseline', () => { writeJson(BASELINE_FILE, current); expect(Object.keys(current).length).toBeGreaterThanOrEqual(0) })
    return
  }
  const baseline = JSON.parse(readFileSync(BASELINE_FILE, 'utf8')) as Record<string, number>
  it('no file names a suite more often than before, and no new file names one', () => {
    const grew = Object.entries(current).filter(([f, n]) => n > (baseline[f] ?? 0)).map(([f, n]) => `${f}: ${baseline[f] ?? 0} -> ${n}`)
    expect(grew, 'Core code must not name a suite; use the suite surface instead').toEqual([])
  })
  it('the baseline is tight', () => {
    const slack = Object.entries(baseline).filter(([f, n]) => (current[f] ?? 0) < n).map(([f]) => f)
    expect(slack, 'Lower the baseline: UPDATE_ARCH_BASELINE=1 npx vitest run tests/architecture').toEqual([])
  })
})
