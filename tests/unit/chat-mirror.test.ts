import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mirrorChats, safeKey } from '../../src/main/chat-mirror'

describe('chat mirror (a copy for the main process; the chats themselves are never touched)', () => {
  it('writes a copy per card, with a path-safe name, and replaces it on the next save', () => {
    const d = mkdtempSync(join(tmpdir(), 'cm-'))
    expect(mirrorChats('vp-x|../../etc/passwd', [{ id: 'c1', msgs: [{ text: 'hi' }] }], d, 5)).toEqual({ ok: true })
    expect(readdirSync(d)).toEqual([`${safeKey('vp-x|../../etc/passwd')}.json`]); expect(safeKey('vp-x|../../etc/passwd')).not.toContain('/')
    const f = join(d, readdirSync(d)[0]!); expect(JSON.parse(readFileSync(f, 'utf8'))).toMatchObject({ savedAt: 5, convs: [{ id: 'c1' }] })
    mirrorChats('vp-x|../../etc/passwd', [], d, 9); expect(JSON.parse(readFileSync(f, 'utf8')).convs).toEqual([]); expect(existsSync(join(d, '..', 'etc'))).toBe(false)
  })
  it('refuses a non-list and a huge copy', () => { const d = mkdtempSync(join(tmpdir(), 'cm-')); expect(mirrorChats('k', 'x' as never, d)).toMatchObject({ ok: false }); expect(mirrorChats('k', [{ t: 'x'.repeat(8_100_000) }], d)).toMatchObject({ ok: false, error: 'Too large to mirror.' }); expect(readdirSync(d)).toEqual([]) })
})
