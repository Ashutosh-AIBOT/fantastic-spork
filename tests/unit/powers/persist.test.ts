import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MonitorStore } from '../../../src/main/dashboard/monitor-store'
import { setCardPower, setCardPowerStatus } from '../../../src/main/dashboard/card-powers'

vi.mock('electron', () => ({ app: { getPath: () => '/tmp' } }))

const vault = { encrypt: (p: string) => Buffer.from(p).toString('base64'), decrypt: (b: string) => Buffer.from(b, 'base64').toString('utf8') }
const dirs: string[] = []
afterEach(async () => { await Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))); dirs.length = 0 })

async function store() {
  const dir = await mkdtemp(join(tmpdir(), 'powers-')); dirs.push(dir)
  const open = () => new MonitorStore({ rootDir: dir, encryptionAvailable: true, vault })
  const first = open()
  const project = await first.upsertProject({ project: { id: '', name: 'P', clientName: 'C', profileId: 'pr', teamId: 'T', appId: 'slack', tokenSource: 'oauth', monitors: [] } as any })
  return { open, project }
}

describe('powers survive the real store (write, restart, read)', () => {
  it('a new card has no powers record, so it stays legacy', async () => {
    const { project } = await store()
    expect(project.powers).toBeUndefined()
  })
  it('a power set on a card is still there after reopening the store', async () => {
    const { open, project } = await store()
    await setCardPower(open(), project.id, 'slack', true, new Date('2026-11-17T10:00:00Z'))
    await setCardPowerStatus(open(), project.id, 'slack', 'degraded', 'slow')
    const again = (await open().listProjects()).find((p) => p.id === project.id)!
    expect(again.powers?.slack).toMatchObject({ enabled: true, status: 'degraded', reason: 'slow', addedAt: '2026-11-17T10:00:00.000Z' })
  })
  it('turning a power off persists, and the card stays gated with an empty-effect record', async () => {
    const { open, project } = await store()
    await setCardPower(open(), project.id, 'whatsapp', true)
    await setCardPower(open(), project.id, 'whatsapp', false)
    const again = (await open().listProjects()).find((p) => p.id === project.id)!
    expect(again.powers?.whatsapp.enabled).toBe(false)
  })
})
