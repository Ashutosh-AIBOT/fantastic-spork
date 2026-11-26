import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  parseDarwinDisks,
  parseWindowsDisks,
  readStorageDarwin,
  readStorageWindows
} from '../../../src/main/laptop/platform/storage'

describe('Ticket 12-storage: Space & Disk on macOS and Windows (recorded outputs)', () => {
  let root: string

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'cosmic-platform-storage-'))
  })

  afterEach(() => {
    rmSync(root, { recursive: true, force: true })
  })

  it('parses macOS df -kP disks (filtering APFS system snapshots) and macOS cache dirs', async () => {
    const dfSample = [
      'Filesystem 1024-blocks Used Available Capacity Mounted on',
      '/dev/disk3s1s1 488245288 10485760 200000000 5% /',
      '/dev/disk3s5 488245288 180000000 200000000 48% /System/Volumes/Data',
      '/dev/disk3s6 488245288 2097152 200000000 2% /System/Volumes/VM'
    ].join('\n')

    const disks = parseDarwinDisks(dfSample)
    expect(disks.map((d) => d.mount)).toEqual(['/', '/System/Volumes/Data'])

    const macHome = join(root, 'mac-home')
    mkdirSync(join(macHome, 'Library', 'Caches', 'pip'), { recursive: true })
    writeFileSync(join(macHome, 'Library', 'Caches', 'pip', 'wheel.bin'), '123456')

    const report = await readStorageDarwin(async () => dfSample, macHome)
    expect(report.disks).toHaveLength(2)
    expect(report.totalCleanableBytes).toBeGreaterThanOrEqual(6)
  })

  it('parses Windows Win32_LogicalDisk JSON and Windows cache dirs', () => {
    const rawProbe = {
      disks: [
        { DeviceID: 'C:', Size: 512000000000, FreeSpace: 128000000000 }
      ]
    }
    const disks = parseWindowsDisks(rawProbe)
    expect(disks).toEqual([
      {
        fs: 'C:',
        mount: 'C:',
        size: 512000000000,
        used: 384000000000,
        avail: 128000000000,
        pct: 75
      }
    ])

    const winHome = join(root, 'win-home')
    const localAppData = join(winHome, 'AppData', 'Local')
    mkdirSync(join(localAppData, 'npm-cache'), { recursive: true })
    writeFileSync(join(localAppData, 'npm-cache', 'pkg.tgz'), 'abcdef')

    const report = readStorageWindows(rawProbe, winHome, localAppData)
    expect(report.disks).toHaveLength(1)
    expect(report.totalCleanableBytes).toBeGreaterThanOrEqual(6)
  })
})
