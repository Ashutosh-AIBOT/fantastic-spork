import { describe, expect, it, vi } from 'vitest'
import { buildCardControl } from '../../../src/main/card-control/build'
import { CardProcessRegistry } from '../../../src/main/card-control/process-registry'
import type { ToolOutcome } from '../../../src/main/card-control/types'
import { CostGuard, MediaToolkit, evaluateApprovalGate, readCardWorldFeed } from '../../../src/main/card-runtime'
import { CARD_TYPES } from '../../../src/shared/card-types'
import { fakeDeps } from './fakes'

const ASH = { personId: 'vp-person-ashutosh', caller: 'mcp:hermes' }
const result = (o: ToolOutcome): unknown => {
  if (o.status !== 'done') throw new Error(`expected done, got ${JSON.stringify(o)}`)
  return o.result
}

describe('Phase 0 architecture, process control, CostGuard & 32-card specs', () => {
  it('exposes full architecture & CARD_SPEC for all 32 user cards via describe_card_architecture', async () => {
    const { deps } = fakeDeps()
    const c = buildCardControl(deps, () => undefined)
    const types = result(await c.call('list_card_types', {}, ASH)) as { totalUserCardTypes: number; readyTypes: unknown[]; comingSoonTypes: unknown[] }
    expect(types.totalUserCardTypes).toBe(32)
    expect(types.readyTypes).toHaveLength(32)
    expect(types.comingSoonTypes).toHaveLength(0)

    for (const ct of CARD_TYPES.filter((t) => !t.system)) {
      const arch = result(await c.call('describe_card_architecture', { cardType: ct.id }, ASH)) as { spec: { id: string; workflows: string[] } | null; worldScrapperFeed: unknown }
      expect(arch.spec?.id).toBe(ct.id)
      expect(arch.spec?.workflows.length).toBeGreaterThan(0)
      expect(arch.worldScrapperFeed).toBeTruthy()
    }
  })

  it('reads full card logs and kills active card processes via CardProcessRegistry', async () => {
    const { deps } = fakeDeps()
    const procReg = new CardProcessRegistry()
    const cancelled = vi.fn()
    const handle = procReg.register({ cardId: 'vp-ashutosh-card-freelance-1', kind: 'sync', label: 'Slack sync', cancel: cancelled })

    deps.processes = procReg
    deps.traces = { recent: (id) => [{ cardId: id, step: 'sync_start' }] }
    deps.scrapeLogs = { forCard: (id) => [{ projectId: id, newMessages: 4 }] }
    const c = buildCardControl(deps, () => undefined)

    const full = result(await c.call('get_card_full_logs', { projectId: 'vp-ashutosh-card-freelance-1' }, ASH)) as { processes: unknown[]; scrapeRuns: unknown[]; traces: unknown[] }
    expect(full.processes).toHaveLength(1)
    expect(full.scrapeRuns).toHaveLength(1)
    expect(full.traces).toHaveLength(1)

    const killed = result(await c.call('kill_card_process', { processId: handle.processId }, ASH)) as { status: string; killedBy: string }
    expect(killed).toMatchObject({ status: 'killed', killedBy: 'mcp:hermes' })
    expect(handle.signal.aborted).toBe(true)
    expect(cancelled).toHaveBeenCalledTimes(1)
  })

  it('enforces CostGuard free-first quotas, ApprovalGate & WorldScrapperCardFeed', async () => {
    const cg = new CostGuard()
    expect(cg.getCardMonthlyCapUsd('c1')).toBe(0)
    cg.configureQuota('c1', 'elevenlabs', 'chars', 100, 'daily', 1000)
    const tk = new MediaToolkit(cg)
    expect(tk.planVoiceover('c1', 'a'.repeat(85), { elevenLabsConfigured: true, now: 1000 })).toMatchObject({ engine: 'elevenlabs_free', charsUsed: 85 })
    expect(tk.planVoiceover('c1', 'a'.repeat(30), { elevenLabsConfigured: true, now: 1000 }).engine).toBe('local_piper')

    expect(evaluateApprovalGate({ cardId: 'c1', kind: 'publish', title: 'Upload', preview: 'Draft' }).requiresApproval).toBe(true)
    expect(evaluateApprovalGate({ cardId: 'c1', kind: 'send', title: 'Auto', preview: 'Hi', autonomousEnabled: true }).requiresApproval).toBe(false)
    expect(evaluateApprovalGate({ cardId: 'c1', kind: 'trade', title: 'Buy', preview: 'Order', autonomousEnabled: true }).requiresApproval).toBe(true)

    const feed = await readCardWorldFeed({ id: 'c1', name: 'YT', cardType: 'youtube_channel' }, {
      searchKnowledge: async () => [{ title: 'AI Shorts Boom', site: 'hn' }]
    })
    expect(feed.spec.families).toContain('news')
    expect(feed.items[0]).toContain('AI Shorts Boom')
  })
})
