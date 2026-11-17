import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

function tsxFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) tsxFiles(p, out)
    else if (p.endsWith('.tsx')) out.push(p)
  }
  return out
}

// A condition written straight after "<>" without braces is drawn as plain text (a past splitting bug).
const STRAY = /<>\s*\n\s*[!\w][^<{}\n]*(&&|\?) \(\s*\n/

describe('JSX expressions', () => {
  it('no component draws a condition as text', () => {
    const bad = tsxFiles('src').filter((f) => STRAY.test(readFileSync(f, 'utf8')))
    expect(bad).toEqual([])
  })
})
