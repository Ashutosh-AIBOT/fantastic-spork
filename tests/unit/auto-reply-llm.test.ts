import { describe, expect, it, vi } from 'vitest'
import { fallbackPersonaReply, generateHumanAutoReply } from '../../src/main/dashboard/auto-reply-llm'
import type { DashboardProject } from '../../src/shared/dashboard-contract'

const project = { id: 'p-free', name: 'Client Acme' } as DashboardProject

describe('Freelancer human-like auto-reply', () => {
  it('uses LLM + conversation history to synthesize a natural reply when llmGenerate is available', async () => {
    const llm = vi.fn(async (_prompt: string, sys?: string) => {
      expect(sys).toContain('Alice: Hey, did you push the API fix?')
      return 'Hey Alice, just pushed the fix and verified the staging tests — ready whenever you want to review.'
    })
    const out = await generateHumanAutoReply({
      project,
      channelId: 'c1',
      channel: { id: 'c1', name: 'acme-dev', agentWrite: true, autoReply: true, autoReplyPersona: 'friendly' },
      history: [{ ts: '1', channelId: 'c1', channelName: 'acme-dev', atIso: '', userId: 'u1', userName: 'Alice', text: 'Hey, did you push the API fix?', source: 'client', isMine: false }],
      latestMsg: { ts: '2', user: 'Alice', text: 'Can you confirm ETA?' },
      persona: 'friendly',
      reason: 'dm',
      llmGenerate: llm
    })
    expect(llm).toHaveBeenCalledTimes(1)
    expect(out).toContain('verified the staging tests')
  })

  it('falls back cleanly to persona template when offline or llmGenerate fails', async () => {
    const out = await generateHumanAutoReply({
      project,
      channelId: 'c1',
      history: [],
      latestMsg: { ts: '2', user: 'Bob', text: 'Hello' },
      persona: 'concise',
      reason: 'dm',
      llmGenerate: async () => { throw new Error('offline') }
    })
    expect(out).toBe('Received. Reviewing now.')
    expect(fallbackPersonaReply('professional', 'dm', '@Bob')).toContain('reviewing this and will get back to you shortly')
  })
})
