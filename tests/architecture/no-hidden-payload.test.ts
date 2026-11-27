import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The repository was infected twice (2026-11) by the "PolinRider" family: an obfuscated loader hidden far to the right of a line in `init` and `eslint.config.mjs`
 * (after a long run of tabs), and `config.bat` / `temp_auto_push.bat` entries put in `.gitignore` so dropped files would not show in `git status`.
 * These checks fail the build if any of that comes back.
 */
const ROOT = process.cwd()
const tracked = (): string[] => execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }).toString('utf8').split('\0').filter(Boolean)
const CODE = /\.(m?js|cjs|ts|tsx|sh|bat|cmd|ps1)$|(^|\/)init$/
const CONFIG_OR_SCRIPT = /(^|\/)[^/]*config[^/]*\.(m?js|cjs|ts)$|^scripts\/|^init$|\.(bat|cmd|sh|ps1)$|(^|\/)\.eslintrc[^/]*$/
const MARKERS = ["global[" + "'!']", "var z = '-*" + "1695'", '95.135.181.' + '84', '.npm-' + 'ws', 'npm-ws-' + 'runner']
const read = (f: string): string | null => { try { return statSync(join(ROOT, f)).size > 2_000_000 ? null : readFileSync(join(ROOT, f), 'utf8') } catch { return null } }
// This file names the markers, so it is the one place they may appear.
const SELF = 'tests/architecture/no-hidden-payload.test.ts'
// The vendored detector must contain the markers to find them; it is exempt only while it is byte-identical to the pinned original.
const DETECTOR = 'security-scanner/modules/polinrider/scan-mac-linux.sh'
const DETECTOR_SHA256 = 'a69700d7232e3aeaddff62643075353faf5706e8b6fb1b7dbe581ae36bbdf678'
const pinnedDetector = (f: string): boolean => f === DETECTOR && (() => { try { return createHash('sha256').update(readFileSync(join(ROOT, f))).digest('hex') === DETECTOR_SHA256 } catch { return false } })()

describe('no hidden payload in the repository', () => {
  const files = tracked().filter((f) => f !== SELF && !pinnedDetector(f))
  it('no tracked file carries a known marker of the loader', () => {
    const hits = files.filter((f) => CODE.test(f) || f.endsWith('.json') || f.endsWith('.md') ? MARKERS.some((m) => (read(f) ?? '').includes(m)) : false)
    expect(hits).toEqual([])
  }, 120_000) // the repository has about 60,000 generated small files to read
  it('no code or config file hides anything far to the right: no line over 5000 characters in a config or script, no run of 30 tabs followed by code', () => {
    const long: string[] = []; const tabs: string[] = []
    for (const f of files) {
      if (!CODE.test(f)) continue
      const text = read(f); if (text === null) continue
      const lines = text.split('\n')
      if (CONFIG_OR_SCRIPT.test(f) && lines.some((l) => l.length > 5000)) long.push(f)
      if (lines.some((l) => /\t{30,}\S/.test(l))) tabs.push(f)
    }
    expect({ long, tabs }).toEqual({ long: [], tabs: [] })
  })
  it('.gitignore does not hide the files the malware drops (config.bat, temp_*push*.bat, any .bat), and none of them is tracked', () => {
    const ignore = (read('.gitignore') ?? '').split('\n').map((l) => l.trim())
    expect(ignore.filter((l) => /(^|\/)(config\.bat|temp_[a-z_]*push[a-z_]*\.bat|\*\.bat)$/.test(l))).toEqual([])
    expect(files.filter((f) => /(^|\/)(config|temp_auto_push|temp_interactive_push)\.bat$/.test(f))).toEqual([])
  })
  it('package.json has no script that runs a file called init, evaluates downloaded code or decodes a payload', () => {
    const scripts = Object.values((JSON.parse(read('package.json') ?? '{}') as { scripts?: Record<string, string> }).scripts ?? {})
    expect(scripts.filter((s) => /\bnode\s+(\.\/)?init\b|\beval\s*\(|curl[^|]*\|\s*(ba)?sh|base64\s+(-d|--decode)|atob\(/.test(s))).toEqual([])
  })
  it('neither file the worm hid in exists at the top (init, eslint.config.mjs), nor a lint script that would load one', () => {
    expect(files).not.toContain('init')
    expect(files).not.toContain('eslint.config.mjs')
    const scripts = (JSON.parse(read('package.json') ?? '{}') as { scripts?: Record<string, string> }).scripts ?? {}
    expect(Object.values(scripts).filter((s) => /\beslint\b/.test(s))).toEqual([])
  })
})
