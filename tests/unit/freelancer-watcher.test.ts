import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cuaCoordinator } from '../../src/main/card-control/cua-coordinator'
import { initFreelancerGoals, readFreelancerGoals, recordGoalStepReport } from '../../src/main/card-control/freelancer-goals'
import {
  getWatcherStatus, reviewFreelancerStep, startFreelancerWatcher, stopFreelancerWatcher, wakeWatcher
} from '../../src/main/card-control/freelancer-watcher'

const temps: string[] = []
afterEach(() => {
  stopFreelancerWatcher('watch-card-1')
  stopFreelancerWatcher('watch-card-2')
  stopFreelancerWatcher('watch-card-3')
  cuaCoordinator.finishSession('watch-card-1')
  cuaCoordinator.finishSession('watch-card-2')
  cuaCoordinator.finishSession('watch-card-3')
  while (temps.length) rmSync(temps.pop()!, { recursive: true, force: true })
  vi.restoreAllMocks()
})

describe('freelancer-watcher Watch-and-Review loop', () => {
  it('marks step needs_fix (never done) and re-dispatches fix prompt when tests fail', async () => {
    const base = mkdtempSync(join(tmpdir(), 'fw-base-'))
    const ws = mkdtempSync(join(tmpdir(), 'fw-ws-'))
    temps.push(base, ws)

    initFreelancerGoals({
      cardId: 'watch-card-1', cardName: 'Watch App', workspacePath: ws,
      requirementsText: 'Build app', steps: ['Step 1', 'Step 2'],
      controller: 'Hermes', vscodeAgent: 'opencode', baseDir: base
    })
    recordGoalStepReport('watch-card-1', { stepId: 'step_1', status: 'ready_for_review', summary: 'Implemented' }, base)

    const dispatch = vi.fn(async (_params: { prompt: string }) => ({ ok: true, vscodeAgent: 'opencode' as const, mode: 'async_spawn' as const, mcpRegistered: { opencode: true, hermes: true } }))
    const callCua = vi.fn(async () => ({ ok: true, tool: 'get_desktop_state' }))

    const res = await reviewFreelancerStep('watch-card-1', {
      baseDir: base, force: true, verifyCommand: 'npm test', verifyUrl: 'http://127.0.0.1:4173',
      deps: {
        execFileAsync: async (file) => {
          if (file === 'npm') throw new Error('1 failing test')
          return { stdout: '', stderr: '' }
        },
        callCua: callCua as never,
        fetchFn: (async () => ({ ok: true })) as never,
        dispatch
      }
    })

    expect(res.status).toBe('needs_fix')
    expect(res.testsOk).toBe(false)
    expect(callCua).toHaveBeenCalledWith('get_desktop_state', { screenshot_out_file: expect.stringContaining('step_1.png') })
    expect(dispatch).toHaveBeenCalledTimes(1)
    expect(dispatch.mock.calls[0]?.[0]?.prompt).toContain('Fix failing verification')
    expect(readFreelancerGoals('watch-card-1', base)?.steps[0]?.status).toBe('needs_fix')
  })

  it('marks step needs_fix when browserOk is false even if tests pass', async () => {
    const base = mkdtempSync(join(tmpdir(), 'fw-base2-'))
    const ws = mkdtempSync(join(tmpdir(), 'fw-ws2-'))
    temps.push(base, ws)

    initFreelancerGoals({
      cardId: 'watch-card-2', cardName: 'Browser Fail App', workspacePath: ws,
      requirementsText: 'UI', steps: ['Render UI'], baseDir: base
    })
    recordGoalStepReport('watch-card-2', { stepId: 'step_1', status: 'ready_for_review' }, base)

    const dispatch = vi.fn(async (_params: { prompt: string }) => ({ ok: true, vscodeAgent: 'opencode' as const, mode: 'async_spawn' as const, mcpRegistered: { opencode: true, hermes: true } }))
    const res = await reviewFreelancerStep('watch-card-2', {
      baseDir: base, force: true, verifyCommand: 'npm test', verifyUrl: 'http://127.0.0.1:5999',
      deps: {
        execFileAsync: async () => ({ stdout: 'ok', stderr: '' }),
        callCua: (async () => ({ ok: false, tool: 'get_desktop_state', error: 'no display' })) as never,
        fetchFn: (async () => ({ ok: false })) as never,
        dispatch
      }
    })

    expect(res.status).toBe('needs_fix')
    expect(res.testsOk).toBe(true)
    expect(res.browserOk).toBe(false)
    expect(dispatch).toHaveBeenCalledTimes(1)
    expect(readFreelancerGoals('watch-card-2', base)?.steps[0]?.status).toBe('needs_fix')
  })

  it('advances step to done via wakeWatcher and auto-OFFs Computer Use at 100%', async () => {
    const base = mkdtempSync(join(tmpdir(), 'fw-base3-'))
    const ws = mkdtempSync(join(tmpdir(), 'fw-ws3-'))
    temps.push(base, ws)

    initFreelancerGoals({
      cardId: 'watch-card-3', cardName: 'Done App', workspacePath: ws,
      requirementsText: 'Done', steps: ['Only Step'], baseDir: base
    })
    cuaCoordinator.requestStart({ cardId: 'watch-card-3', cardName: 'Done App', level: 'L12', agent: 'Xomni', source: 'sidebar', task: 'Only Step', resource: 'vscode' })
    startFreelancerWatcher('watch-card-3', {
      baseDir: base, intervalMs: 60_000, verifyCommand: 'npm test', verifyUrl: 'http://127.0.0.1:4173',
      deps: {
        execFileAsync: async () => ({ stdout: 'PASS', stderr: '' }),
        callCua: (async (tool: string) => ({ ok: true, tool })) as never,
        fetchFn: (async () => ({ ok: true })) as never
      }
    })
    expect(getWatcherStatus('watch-card-3').active).toBe(true)

    recordGoalStepReport('watch-card-3', { stepId: 'step_1', status: 'ready_for_review' }, base)
    const res = await wakeWatcher('watch-card-3', { stepId: 'step_1' })

    expect(res.status).toBe('done')
    expect(res.testsOk).toBe(true)
    expect(res.browserOk).toBe(true)
    expect(res.screenshotPath).toContain('step_1.png')
    expect(readFreelancerGoals('watch-card-3', base)?.completionPercent).toBe(100)
    expect(getWatcherStatus('watch-card-3').active).toBe(false)
    expect(cuaCoordinator.getState().sessions.find((s) => s.cardId === 'watch-card-3')).toBeUndefined()
  })
})
