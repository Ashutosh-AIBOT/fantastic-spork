import { describe, expect, it } from 'vitest'
import { LEVEL_AI_NAMES, resolveCardAiName } from '../../src/shared/card-ai-names'

describe('resolveCardAiName', () => {
  it('assigns Xomni exclusively to L1 The Void and distinct names from L2 to L12', () => {
    expect(resolveCardAiName({ level: 'L1' })).toBe('Xomni')
    expect(resolveCardAiName({ level: 'app' })).toBe('Xomni')
    expect(resolveCardAiName({ level: 'L2' })).toBe('Aether')
    expect(resolveCardAiName({ level: 'L6' })).toBe('Gaia')
    expect(resolveCardAiName({ level: 'L9' })).toBe('Observer')
    expect(resolveCardAiName({ level: 'L10' })).toBe('Chérie')
    expect(resolveCardAiName({ level: 'L11' })).toBe('Chérie')
    expect(resolveCardAiName({ level: 'L12' })).toBe('Chérie')
    expect(Object.values(LEVEL_AI_NAMES).filter((n) => n === 'Xomni')).toHaveLength(1)
  })

  it('prefers explicit customName when provided', () => {
    expect(resolveCardAiName({ level: 'L11', customName: 'Nova' })).toBe('Nova')
  })
})

