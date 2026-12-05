import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { dispatchToVsCodeAgent } from '../../src/main/card-control/tools/vscode-agent-dispatch'

const temps: string[] = []
afterEach(() => {
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('dispatchToVsCodeAgent (editor dispatch disabled)', () => {
  it('never opens an editor or spawns anything, and never calls computer-use, for opencode', async () => {
    const ws = mkdtempSync(join(tmpdir(), 'oc-ws-'))
    temps.push(ws)
    const callCua = vi.fn()

    const res = await dispatchToVsCodeAgent({
      cardId: 'proj-free-oc',
      workspacePath: ws,
      prompt: 'Implement login form',
      vscodeAgent: 'opencode',
      controller: 'Hermes',
      stepId: 'step_1',
      personId: 'vp-person-ashutosh'
    }, { callCua: callCua as never })

    expect(res.ok).toBe(false)
    expect(res.mode).toBe('disabled')
    expect(callCua).not.toHaveBeenCalled()
  })

  it('never opens an editor for antigravity either', async () => {
    const ws = mkdtempSync(join(tmpdir(), 'agy-ws-'))
    temps.push(ws)
    const callCua = vi.fn()
    const enableKwin = vi.fn()

    const res = await dispatchToVsCodeAgent({
      cardId: 'proj-free-agy',
      workspacePath: ws,
      prompt: 'Build TicTacToe UI',
      vscodeAgent: 'antigravity',
      controller: 'OpenClaw',
      stepId: 'step_2'
    }, { callCua: callCua as never, enableKwin: enableKwin as never })

    expect(res.ok).toBe(false)
    expect(res.mode).toBe('disabled')
    expect(callCua).not.toHaveBeenCalled()
    expect(enableKwin).not.toHaveBeenCalled()
  })

  it('returns the same disabled result regardless of codeBin (kate or code)', async () => {
    const ws = mkdtempSync(join(tmpdir(), 'kate-ws-'))
    temps.push(ws)
    const res = await dispatchToVsCodeAgent({
      cardId: 'proj-free-kate',
      workspacePath: ws,
      prompt: 'Build TicTacToe UI',
      vscodeAgent: 'opencode',
      controller: 'Hermes',
      stepId: 'step_3'
    }, { codeBin: 'kate' })
    expect(res.ok).toBe(false)
    expect(res.mode).toBe('disabled')
    expect(res.error).toBeTruthy()
  })
})
