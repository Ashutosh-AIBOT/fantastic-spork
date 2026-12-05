import { describe, expect, it } from 'vitest'
import { voiceReplyPatch } from '../../src/renderer/src/components/xomni-voice/voice-chat-sync'

describe('voiceReplyPatch', () => {
  it('goals mode: extracts the fenced plan into job.plan and speaks only the text before it', () => {
    const reply = "Here's your plan.\n\n```json\n[{\"title\":\"Fix the bug\",\"minutes\":10,\"priority\":1}]\n```"
    const patch = voiceReplyPatch('goals', reply)
    expect(patch.text).toBe("Here's your plan.")
    expect(patch.job).toMatchObject({ mode: 'goals', status: 'done' })
    expect(patch.job?.plan).toEqual([{ title: 'Fix the bug', minutes: 10, priority: 1 }])
  })

  it('goals mode with no fenced plan: no job.plan, text unchanged', () => {
    const patch = voiceReplyPatch('goals', 'Just talking, no plan here.')
    expect(patch.text).toBe('Just talking, no plan here.')
    expect(patch.job).toMatchObject({ mode: 'goals', status: 'done' })
    expect(patch.job?.plan).toBeUndefined()
  })

  it('system mode: tags job.mode system, text unchanged', () => {
    const patch = voiceReplyPatch('system', 'All checks are clear.')
    expect(patch.text).toBe('All checks are clear.')
    expect(patch.job).toEqual({ mode: 'system', status: 'done' })
  })

  it('normal mode or no mode: no job tag at all, matching today\'s plain-message behavior', () => {
    expect(voiceReplyPatch('normal', 'hi')).toEqual({ text: 'hi' })
    expect(voiceReplyPatch(undefined, 'hi')).toEqual({ text: 'hi' })
  })
})
