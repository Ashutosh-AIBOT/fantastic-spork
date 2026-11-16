import { describe, expect, it } from 'vitest'
import { REDACTED, redact } from '../../../src/shared/trace'

// Every secret below is an obviously fake placeholder shaped like the real thing.
describe('redact', () => {
  it('hides values under secret-looking keys, at any depth', () => {
    const out = redact({ apiKey: 'abc', nested: { Authorization: 'x', cookie: 'c', ok: 1 }, list: [{ password: 'p' }] }) as any
    expect(out.apiKey).toBe(REDACTED)
    expect(out.nested).toEqual({ Authorization: REDACTED, cookie: REDACTED, ok: 1 })
    expect(out.list[0].password).toBe(REDACTED)
  })
  it.each([
    'nvapi-FAKEFAKEFAKEFAKE0000', 'xoxb-0000000000-FAKEFAKEFA', 'ghp_FAKEFAKEFAKEFAKEFAKEFAKE', 'AKIAFAKEFAKEFAKE0000',
    'Bearer FAKEFAKEFAKE.FAKE', 'sk-FAKEFAKEFAKEFAKEFAKE'
  ])('masks a secret inside free text: %s', (secret) => {
    expect(JSON.stringify(redact({ note: `sent with ${secret} ok` }))).not.toContain(secret)
  })
  it('cuts message bodies to 80 chars and reports the real length', () => {
    const out = redact({ text: 'a'.repeat(500), other: 'b'.repeat(500) }) as any
    expect(out.text.startsWith('a'.repeat(80))).toBe(true)
    expect(out.text).toContain('500 chars')
    expect(out.other).toContain('500 chars')
  })
  it('survives cycles, deep nesting, long lists, functions and errors', () => {
    const a: any = { n: 1 }; a.self = a
    expect((redact(a) as any).self).toBe('[circular]')
    let deep: any = { v: 1 }; for (let i = 0; i < 20; i++) deep = { deep }
    expect(JSON.stringify(redact(deep))).toContain('[deep]')
    expect((redact(Array.from({ length: 50 }, (_, i) => i)) as unknown[]).length).toBe(21)
    expect((redact({ f: () => 1 }) as any).f).toBeUndefined()
    expect(redact(new Error('boom nvapi-FAKEFAKEFAKE0000'))).toEqual({ name: 'Error', message: `boom ${REDACTED}` })
  })
  it('passes primitives through', () => {
    expect(redact(5)).toBe(5)
    expect(redact(null)).toBeNull()
    expect(redact(true)).toBe(true)
  })
})
