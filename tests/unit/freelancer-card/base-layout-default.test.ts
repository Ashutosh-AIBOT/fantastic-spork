import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { BASE_APP_PRESETS, DEFAULT_BASE_APP_LAYOUT, getBaseLayoutItems } from '../../../src/shared/base-app-presets'
import { DEFAULT_APP_SETTINGS } from '../../../src/shared/ipc-contract'

const SRC = resolve(__dirname, '../../../src')
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(n) ? [p] : []
  })
}

describe('F01: Option 2 (Extended) with AgentWork is the default layout', () => {
  it('the shared default is Option 2', () => {
    expect(DEFAULT_BASE_APP_LAYOUT).toBe('extended')
    expect(DEFAULT_APP_SETTINGS.baseAppLayout).toBe(DEFAULT_BASE_APP_LAYOUT)
    expect(getBaseLayoutItems().map((i) => i.id)).toEqual(getBaseLayoutItems('extended').map((i) => i.id))
  })

  it('Option 1 stays the three platform tabs only (no AgentWork)', () => {
    expect(BASE_APP_PRESETS.standard.map((i) => i.id)).toEqual(['slack', 'teams', 'whatsapp'])
  })

  it('Option 2 and Option 3 include AgentWork as a link to the portal; Option 0 and 1 do not', () => {
    for (const key of ['extended', 'full'] as const) {
      const item = BASE_APP_PRESETS[key].find((i) => i.id === 'agentwork')
      expect(item, key).toMatchObject({ name: 'AgentWork', type: 'link', url: 'https://agents.excellencetechnologies.in' })
    }
    for (const key of ['none', 'standard'] as const) expect(BASE_APP_PRESETS[key].some((i) => i.id === 'agentwork')).toBe(false)
  })

  it('no code still falls back to the old default: every literal fallback equals the shared default', () => {
    const bad: string[] = []
    const re = /baseAppLayout\s*(?:\?\?|=)\s*'(\w+)'|BaseAppLayoutKey>\(\s*(?:\w+\s*\?\?\s*)?'(\w+)'\s*\)|propBaseAppLayout\s*\?\?\s*'(\w+)'/g
    for (const f of files(SRC)) {
      const text = readFileSync(f, 'utf8')
      let m: RegExpExecArray | null
      while ((m = re.exec(text)) !== null) {
        const v = m[1] ?? m[2] ?? m[3]
        if (v !== DEFAULT_BASE_APP_LAYOUT) bad.push(`${f.replace(SRC, 'src')}: '${v}'`)
      }
    }
    expect(bad).toEqual([])
  })

  it('the main-process settings reader falls back to the default for missing or unknown values', async () => {
    const { mkdtemp, writeFile, rm } = await import('node:fs/promises')
    const { tmpdir } = await import('node:os')
    const { AppSettingsStore } = await import('../../../src/main/app-settings')
    const dir = await mkdtemp(join(tmpdir(), 'cosmic-settings-'))
    try {
      for (const body of ['{}', '{"baseAppLayout":"nonsense"}', 'not json']) {
        const file = join(dir, 'app-settings.json')
        await writeFile(file, body)
        expect((await new AppSettingsStore(file).get()).baseAppLayout).toBe('extended')
      }
      await writeFile(join(dir, 'app-settings.json'), '{"baseAppLayout":"standard","layoutDefaultVersion":2}') // already migrated: keep the choice
      expect((await new AppSettingsStore(join(dir, 'app-settings.json')).get()).baseAppLayout).toBe('standard')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('migrates an old saved Option 1 to Option 2 once, then keeps the owner\'s later choice', async () => {
    const { mkdtemp, writeFile, rm, readFile } = await import('node:fs/promises')
    const { tmpdir } = await import('node:os')
    const { AppSettingsStore } = await import('../../../src/main/app-settings')
    const dir = await mkdtemp(join(tmpdir(), 'cosmic-settings-mig-'))
    const file = join(dir, 'app-settings.json')
    try {
      await writeFile(file, '{"baseAppLayout":"standard"}') // written before the default changed
      const store = new AppSettingsStore(file)
      expect((await store.get()).baseAppLayout).toBe('extended')
      await store.set({ baseAppLayout: 'standard' }) // the owner now chooses Option 1 on purpose
      expect(JSON.parse(await readFile(file, 'utf8')).baseAppLayout).toBe('standard')
      expect((await new AppSettingsStore(file).get()).baseAppLayout).toBe('standard')
      await store.set({ baseAppLayout: 'full' })
      expect((await new AppSettingsStore(file).get()).baseAppLayout).toBe('full')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })
})
