import { constants } from 'node:os'
import { describe, expect, it } from 'vitest'
import {
  ResourceGovernor,
  budgetForMode,
  buildLowPriorityCommand,
  type GovernorProgressEvent,
  type SystemReadings
} from '../../../security-scanner/core/governor'

describe('Ticket 29: ResourceGovernor', () => {
  it('pauses on low RAM (< 512 MiB) and resumes automatically when RAM recovers', async () => {
    let readings: SystemReadings = {
      memAvailableMiB: 320,
      onBattery: false,
      batteryPct: 100,
      fullscreenActive: false,
      cpuTempC: 55
    }
    const events: GovernorProgressEvent[] = []
    const gov = new ResourceGovernor({ readSystem: () => readings, pollIntervalMs: 10 })
    gov.onProgress((ev) => events.push(ev))

    setTimeout(() => {
      readings = { ...readings, memAvailableMiB: 2048 }
    }, 35)

    const result = await gov.runHeavy('mini', async (ctx) => {
      ctx.reportProgress('scanning', 50, 1000)
      await ctx.waitIfPaused('scanning', 50)
      return 'done'
    })

    expect(result).toBe('done')
    expect(events.some((e) => e.pausedReason?.includes('Low RAM'))).toBe(true)
    expect(events.some((e) => e.step === 'scanning' && e.pct === 50 && e.pausedReason === null)).toBe(true)
  })

  it('pauses on low battery (< 40% on battery) and resumes on AC power', async () => {
    let readings: SystemReadings = {
      memAvailableMiB: 4096,
      onBattery: true,
      batteryPct: 25,
      fullscreenActive: false,
      cpuTempC: 50
    }
    const events: GovernorProgressEvent[] = []
    const gov = new ResourceGovernor({ readSystem: () => readings, pollIntervalMs: 10 })
    gov.onProgress((ev) => events.push(ev))

    setTimeout(() => {
      readings = { ...readings, onBattery: false }
    }, 30)

    await gov.runHeavy('l2', async () => 'ok')
    expect(events.some((e) => e.pausedReason?.includes('Battery low'))).toBe(true)
  })

  it('never overlaps two heavy jobs and runs light jobs concurrently', async () => {
    const gov = new ResourceGovernor({ pollIntervalMs: 5, maxLightConcurrency: 3 })
    let heavyActive = 0
    let maxHeavyActive = 0

    await Promise.all([
      gov.runHeavy('mini', async () => {
        heavyActive++
        maxHeavyActive = Math.max(maxHeavyActive, heavyActive)
        await new Promise((r) => setTimeout(r, 25))
        heavyActive--
      }),
      gov.runHeavy('full', async () => {
        heavyActive++
        maxHeavyActive = Math.max(maxHeavyActive, heavyActive)
        await new Promise((r) => setTimeout(r, 15))
        heavyActive--
      })
    ])

    expect(maxHeavyActive).toBe(1)

    let lightActive = 0
    let maxLightActive = 0
    await Promise.all(
      Array.from({ length: 5 }, () =>
        gov.runLight(async () => {
          lightActive++
          maxLightActive = Math.max(maxLightActive, lightActive)
          await new Promise((r) => setTimeout(r, 15))
          lightActive--
        })
      )
    )
    expect(maxLightActive).toBe(3)
  })

  it('computes budgets per mode and builds OS-specific low-priority commands', () => {
    expect(budgetForMode('mini', 8)).toEqual({ maxCores: 1, maxRamMiB: 1024, ramFloorMiB: 512 })
    expect(budgetForMode('l2', 8)).toEqual({ maxCores: 2, maxRamMiB: 2048, ramFloorMiB: 768 })
    expect(budgetForMode('full', 8)).toEqual({ maxCores: 4, maxRamMiB: 4096, ramFloorMiB: 1843 })

    expect(buildLowPriorityCommand('clamscan', ['/tmp'], 'linux')).toEqual({
      bin: 'nice',
      args: ['-n', '19', 'ionice', '-c', '3', 'clamscan', '/tmp']
    })
    expect(buildLowPriorityCommand('clamscan', ['/tmp'], 'darwin')).toEqual({
      bin: 'taskpolicy',
      args: ['-b', 'clamscan', '/tmp']
    })
    expect(buildLowPriorityCommand('MpCmdRun.exe', ['-Scan'], 'win32')).toEqual({
      bin: 'MpCmdRun.exe',
      args: ['-Scan'],
      priority: constants.priority.PRIORITY_BELOW_NORMAL
    })
  })
})
