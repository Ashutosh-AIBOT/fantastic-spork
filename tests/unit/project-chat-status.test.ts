import { describe, expect, it } from 'vitest'
import { statusOrNone } from '../../src/main/dashboard/project-chat-status'

describe('the chat status of a project that was deleted (found in the real log)', () => {
  const ok = { hasKey: true, model: 'm', modelSource: 'project', keySource: 'project' } as const
  it('a card left open on a deleted project gets "no key", not an error', async () => {
    const gone = { status: async () => { throw Object.assign(new Error('This project no longer exists.'), { code: 'PROJECT_NOT_FOUND' }) } }
    expect(await statusOrNone(gone, 'x')).toEqual({ hasKey: false, model: '', modelSource: 'none', keySource: 'none' })
  })
  it('a real status passes through, and any other failure is still an error', async () => {
    expect(await statusOrNone({ status: async () => ok }, 'x')).toEqual(ok)
    await expect(statusOrNone({ status: async () => { throw Object.assign(new Error('disk'), { code: 'INTERNAL' }) } }, 'x')).rejects.toThrow('disk')
  })
})
