import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SRC_ROOT, UPDATE_BASELINES, readText, walk, writeJson } from './helpers/source-files'

/**
 * Code-health ratchet: these smells may only go down. Fix some, then run
 * `UPDATE_ARCH_BASELINE=1 npx vitest run tests/architecture` to record the lower number.
 */
const BASELINE_FILE = join(__dirname, 'code-health-baseline.json')
const PATTERNS = {
  any: /:\s*any\b|\bas any\b|<any>/g,
  emptyCatch: /catch\s*(\([^)]*\))?\s*\{\s*\}/g,
  consoleCalls: /\bconsole\.(log|warn|error|info|debug)\(/g
} as const
type Metric = keyof typeof PATTERNS

function measure(): Record<Metric, number> {
  const out = { any: 0, emptyCatch: 0, consoleCalls: 0 }
  for (const file of walk(SRC_ROOT, (n) => /\.(ts|tsx)$/.test(n))) {
    const text = readText(file)
    for (const m of Object.keys(PATTERNS) as Metric[]) out[m] += (text.match(PATTERNS[m]) ?? []).length
  }
  return out
}

describe('code health ratchet', () => {
  const current = measure()
  if (UPDATE_BASELINES) {
    it('rewrites the code-health baseline', () => {
      writeJson(BASELINE_FILE, current)
      expect(current.any).toBeGreaterThanOrEqual(0)
    })
    return
  }
  const baseline = JSON.parse(readFileSync(BASELINE_FILE, 'utf8')) as Record<Metric, number>
  it.each(Object.keys(PATTERNS) as Metric[])('%s never grows', (m) => {
    expect(current[m], `${m} grew from ${baseline[m]}; fix the new one instead of adding more`).toBeLessThanOrEqual(baseline[m])
  })
  it.each(Object.keys(PATTERNS) as Metric[])('%s baseline is tight', (m) => {
    expect(current[m], `${m} is now ${current[m]}; lower the baseline (UPDATE_ARCH_BASELINE=1)`).toBe(baseline[m])
  })
})
