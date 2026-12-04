import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { ensureCosmicHermesProfile, ensureStandaloneGateway } from '../../src/main/laptop/hermes-profile'

const temps: string[] = []
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
})

describe('hermes-profile zero-sudo standalone setup', () => {
  it('injects gateway.standalone: true when absent or false', () => {
    expect(ensureStandaloneGateway('model:\n  default: x\ngateway:\n  multiplex_profiles: true\n')).toContain('gateway:\n  standalone: true\n  multiplex_profiles: true')
    expect(ensureStandaloneGateway('gateway:\n  standalone: false\n')).toContain('  standalone: true\n')
    expect(ensureStandaloneGateway('model:\n  default: x\n')).toContain('gateway:\n  standalone: true\n')
  })

  it('syncs config.yaml/.env/auth.json from ~/.hermes into profiles/cosmic with standalone: true', () => {
    const home = mkdtempSync(join(tmpdir(), 'hermes-prof-'))
    temps.push(home)
    const base = join(home, '.hermes')
    mkdirSync(base, { recursive: true })
    writeFileSync(join(base, 'config.yaml'), 'gateway:\n  multiplex_profiles: true\n', 'utf8')
    writeFileSync(join(base, '.env'), 'NVIDIA_API_KEY=test\n', 'utf8')

    const dir = ensureCosmicHermesProfile(home)
    const cfg = readFileSync(join(dir, 'config.yaml'), 'utf8')
    expect(cfg).toContain('standalone: true')
    expect(readFileSync(join(dir, '.env'), 'utf8')).toContain('NVIDIA_API_KEY=test')
  })
})
