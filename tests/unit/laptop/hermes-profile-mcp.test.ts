import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { registerAgentMcp } from '../../../src/main/laptop/agent-bridge'
import {
  cosmicHermesHome,
  ensureCosmicHermesProfile,
  hermesEnv,
  probeHermesHealth,
  resetHermesProbeCache
} from '../../../src/main/laptop/hermes-profile'
import {
  OPENCODE_FREE_MODEL,
  upsertHermesMcpConfig,
  upsertOpencodeMcpConfig
} from '../../../src/main/laptop/mcp-config-register'

const dirs: string[] = []
function tempHome(): string {
  const d = mkdtempSync(join(tmpdir(), 'hermes-prof-'))
  dirs.push(d)
  return d
}

afterEach(() => {
  resetHermesProbeCache()
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true })
})

describe('Zero-sudo Hermes profile isolation & health probing', () => {
  it('initializes ~/.hermes/profiles/cosmic, syncs config.yaml/.env/auth.json, and sets HERMES_HOME', () => {
    const h = tempHome()
    const base = join(h, '.hermes')
    mkdirSync(base, { recursive: true })
    writeFileSync(join(base, 'config.yaml'), 'model:\n  default: test\nplatforms:\n  webhook:\n    enabled: true\n')
    writeFileSync(join(base, '.env'), 'NVIDIA_API_KEY=secret\n')
    writeFileSync(join(base, 'auth.json'), '{"ok":true}\n')

    const prof = ensureCosmicHermesProfile(h)
    expect(prof).toBe(cosmicHermesHome(h))
    expect(hermesEnv({}, h).HERMES_HOME).toBe(prof)
    expect(readFileSync(join(prof, '.env'), 'utf8')).toContain('NVIDIA_API_KEY=secret')
    expect(readFileSync(join(prof, 'auth.json'), 'utf8')).toContain('"ok":true')
    expect(readFileSync(join(prof, 'config.yaml'), 'utf8')).toContain('default: test')

    // Register an MCP in the profile, then touch base config.yaml newer -> cosmic_card* entries stay preserved
    const updatedProfile = upsertHermesMcpConfig(readFileSync(join(prof, 'config.yaml'), 'utf8'), 'cosmic_card', ['/opt/mcp.mjs', 'vp-person-ashutosh', '--agent', 'hermes'])
    writeFileSync(join(prof, 'config.yaml'), updatedProfile)
    const future = new Date(Date.now() + 10_000)
    writeFileSync(join(base, 'config.yaml'), 'model:\n  default: updated\nplatforms:\n  webhook:\n    enabled: true\n')
    utimesSync(join(base, 'config.yaml'), future, future)

    ensureCosmicHermesProfile(h)
    const merged = readFileSync(join(prof, 'config.yaml'), 'utf8')
    expect(merged).toContain('default: updated')
    expect(merged).toContain('cosmic_card:')
    expect(merged.indexOf('cosmic_card:')).toBeLessThan(merged.indexOf('platforms:'))
  })

  it('probes port 9119, live gateway PID, and cached ACP readiness cleanly', async () => {
    const h = tempHome()
    expect(await probeHermesHealth(new Set([9119]), { home: h, force: true })).toMatchObject({ online: true, port9119: true })

    // Stale PID should NOT report gatewayRunning
    const prof = ensureCosmicHermesProfile(h)
    writeFileSync(join(prof, 'gateway.lock'), JSON.stringify({ pid: 999999999 }))
    expect(await probeHermesHealth(new Set(), { home: h, force: true, checkAcp: async () => false })).toEqual({
      online: false, port9119: false, gatewayRunning: false, acpReady: false
    })

    // Live PID reports gatewayRunning
    writeFileSync(join(prof, 'gateway.lock'), JSON.stringify({ pid: process.pid }))
    expect(await probeHermesHealth(new Set(), { home: h, force: true })).toMatchObject({ online: true, gatewayRunning: true })

    // ACP check fallback works when port & gateway are down
    rmSync(join(prof, 'gateway.lock'))
    expect(await probeHermesHealth(new Set(), { home: h, force: true, checkAcp: async () => true })).toMatchObject({ online: true, acpReady: true })
  })
})

describe('Hermes YAML mcp_servers & OpenCode JSONC MCP registration', () => {
  it('inserts inside mcp_servers: before platforms:, strips stray platforms entry, and updates when --card changes', () => {
    const original = [
      'model:',
      '  default: test',
      'mcp_servers:',
      '  other_tool:',
      '    command: npx',
      '    args:',
      '      - foo',
      'platforms:',
      '  webhook:',
      '    enabled: true',
      '  cosmic_card_p1:',
      '    command: node',
      '    args:',
      '      - /old/cosmic-card-mcp.mjs',
      ''
    ].join('\n')

    const step1 = upsertHermesMcpConfig(original, 'cosmic_card_p1', ['/new/cosmic-card-mcp.mjs', 'vp-person-ashutosh', '--agent', 'hermes', '--card', 'card-1'])
    expect(step1.indexOf('cosmic_card_p1:')).toBeGreaterThan(step1.indexOf('mcp_servers:'))
    expect(step1.indexOf('cosmic_card_p1:')).toBeLessThan(step1.indexOf('platforms:'))
    expect(step1).toContain('card-1')
    expect(step1).not.toContain('/old/cosmic-card-mcp.mjs')
    expect(step1).toContain('other_tool:')
    expect(step1).toContain('webhook:')

    const step2 = upsertHermesMcpConfig(step1, 'cosmic_card_p1', ['/new/cosmic-card-mcp.mjs', 'vp-person-ashutosh', '--agent', 'hermes', '--card', 'card-2'])
    expect(step2).toContain('card-2')
    expect(step2).not.toContain('card-1')
  })

  it('parses opencode.jsonc with comments/trailing commas, preserves existing MCPs, and sets free default model if unset', () => {
    const jsonc = `{
      // OpenCode config
      "$schema": "https://opencode.ai/config.json",
      /* block comment */
      "mcp": {
        "gsd": { "type": "local", "command": ["npx", "gsd"], "enabled": true, },
      },
    }`
    const out1 = JSON.parse(upsertOpencodeMcpConfig(jsonc, ['/app/cosmic-card-mcp.mjs', 'vp-person-ashutosh', '--agent', 'opencode', '--card', 'free-1']))
    expect(out1.model).toBe(OPENCODE_FREE_MODEL)
    expect(out1.mcp.gsd.enabled).toBe(true)
    expect(out1.mcp['cosmic-card']).toEqual({
      type: 'local',
      command: ['node', '/app/cosmic-card-mcp.mjs', 'vp-person-ashutosh', '--agent', 'opencode', '--card', 'free-1'],
      enabled: true
    })

    // Existing custom model must NOT be overwritten
    const withModel = JSON.stringify({ model: 'anthropic/claude-sonnet-4', mcp: {} })
    const out2 = JSON.parse(upsertOpencodeMcpConfig(withModel, ['/app/cosmic-card-mcp.mjs', 'vp-person-ashutosh', '--agent', 'opencode']))
    expect(out2.model).toBe('anthropic/claude-sonnet-4')
  })

  it('registerAgentMcp writes isolated Hermes profile config and OpenCode jsonc', async () => {
    const h = tempHome()
    mkdirSync(join(h, '.hermes'), { recursive: true })
    writeFileSync(join(h, '.hermes', 'config.yaml'), 'mcp_servers: {}\nplatforms:\n  webhook:\n    enabled: true\n')

    const s1 = await registerAgentMcp('hermes', 'vp-person-ashutosh', 'card-abc', { home: h, scriptPath: '/opt/cosmic-card-mcp.mjs' })
    expect(s1.mcp.hermesRegistered).toBe(true)
    const profCfg = readFileSync(join(cosmicHermesHome(h), 'config.yaml'), 'utf8')
    expect(profCfg).toContain('cosmic_card_card_abc:')
    expect(profCfg.indexOf('cosmic_card_card_abc:')).toBeLessThan(profCfg.indexOf('platforms:'))

    const s2 = await registerAgentMcp('opencode', 'vp-person-ashutosh', 'card-abc', { home: h, scriptPath: '/opt/cosmic-card-mcp.mjs' })
    expect(s2.mcp.opencodeRegistered).toBe(true)
    const ocFile = join(h, '.config', 'opencode', 'opencode.jsonc')
    expect(existsSync(ocFile)).toBe(true)
    const oc = JSON.parse(readFileSync(ocFile, 'utf8'))
    expect(oc.model).toBe(OPENCODE_FREE_MODEL)
    expect(oc.mcp['cosmic-card'].command).toEqual(['node', '/opt/cosmic-card-mcp.mjs', 'vp-person-ashutosh', '--agent', 'opencode', '--card', 'card-abc'])
  })

  it('strips legacy cosmic_card under platforms: even when registering a different card key, and keeps profile newer than base', async () => {
    const h = tempHome()
    mkdirSync(join(h, '.hermes'), { recursive: true })
    writeFileSync(join(h, '.hermes', 'config.yaml'), [
      'model:',
      '  default: test',
      'platforms:',
      '  webhook:',
      '    enabled: true',
      '  cosmic_card:',
      '    command: node',
      '    args:',
      '      - /old/cosmic-card-mcp.mjs',
      ''
    ].join('\n'))

    await registerAgentMcp('hermes', 'vp-person-ashutosh', 'free-99', { home: h, scriptPath: '/opt/cosmic-card-mcp.mjs' })
    ensureCosmicHermesProfile(h)
    const profCfg = readFileSync(join(cosmicHermesHome(h), 'config.yaml'), 'utf8')
    expect(profCfg).toContain('cosmic_card_free_99:')
    expect(profCfg.slice(profCfg.indexOf('platforms:'))).not.toContain('cosmic-card-mcp.mjs')
  })
})
