import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  computeConfidenceScore,
  runFullWeeklyScanV2
} from '../../../security-scanner/core/full-v2'

describe('Ticket 18: Full Weekly Scan v2 + Coverage + Confidence Score', () => {
  let root: string

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'cosmic-full-v2-'))
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  it('drops confidence when layers are skipped and caps score at 40 with open HIGH findings', () => {
    const partial = computeConfidenceScore({
      layersRan: ['L1', 'L2'],
      feedAgeDays: 0,
      openHighOrCriticalCount: 0,
      enginesCount: 2,
      skippedSteps: [{ layer: 'L3', toolId: 'yara', reason: 'not installed' }]
    })
    expect(partial.score).toBe(35)
    expect(partial.cappedAt40).toBe(false)
    expect(partial.summary).toContain('no known malware found by 2 engines; confidence 35/100; not checked:')
    expect(partial.summary.toLowerCase()).not.toContain('clean')
    expect(partial.summary.toLowerCase()).not.toContain('no virus')

    const capped = computeConfidenceScore({
      layersRan: ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7'],
      feedAgeDays: 0,
      openHighOrCriticalCount: 1,
      enginesCount: 7,
      skippedSteps: []
    })
    expect(capped.score).toBe(40)
    expect(capped.cappedAt40).toBe(true)
    expect(capped.raiseSuggestions[0]).toContain('40/100 cap')
  })

  it('checkpoints mid-ClamAV pause and resumes without rescanning finished steps', async () => {
    const cpPath = join(root, 'full-checkpoint.json')
    const executed: string[] = []
    const execLayer = vi.fn(async (layer: { id: string; toolId: string }) => {
      executed.push(layer.id)
      return { stdout: '', filesScanned: 100 }
    })

    // First run pauses right before L2 (ClamAV)
    const first = await runFullWeeklyScanV2({
      checkpointPath: cpPath,
      isInstalled: () => true,
      execLayer,
      pauseBeforeLayer: 'L2'
    })
    expect(first.pausedAtLayer).toBe('L2')
    expect(executed).toEqual(['L1'])

    // Resume from checkpoint -> L1 is NOT re-executed; L2..L7 run
    const second = await runFullWeeklyScanV2({
      checkpointPath: cpPath,
      isInstalled: () => true,
      execLayer
    })
    expect(second.pausedAtLayer).toBeNull()
    expect(executed).toEqual(['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7'])
    expect(second.confidence.score).toBe(100)
  })
})
