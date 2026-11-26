import { describe, expect, it } from 'vitest'
import { cleanSafeCaches, parseStorageDf } from '../../../src/main/laptop/storage'
import { parseSecurityPorts } from '../../../src/main/laptop/security'
import { SMART_ROWS } from '../../../src/renderer/src/components/smart-ai/smart-pages'
import { COMPUTER_GROUPS } from '../../../src/renderer/src/components/smart-ai/computer-rows'

describe('Laptop Storage & Security', () => {
  it('enforces safe cache whitelist and rejects non-cache paths', async () => {
    const res = await cleanSafeCaches(['/home/creator/Projects', 'etc-passwd', 'non-existent-id'])
    expect(res.cleaned).toEqual([])
    expect(res.rejected).toEqual(['/home/creator/Projects', 'etc-passwd', 'non-existent-id'])
    expect(res.totalFreedBytes).toBe(0)
  })

  it('parses df -kP output into disk metrics', () => {
    const sample = [
      'Filesystem 1024-blocks Used Available Capacity Mounted on',
      '/dev/nvme0n1p2 500000000 400000000 100000000 80% /',
      '/dev/nvme0n1p1 1000000 140000 860000 14% /boot/efi'
    ].join('\n')
    const disks = parseStorageDf(sample)
    expect(disks).toHaveLength(2)
    expect(disks[0]).toMatchObject({ mount: '/', pct: 80 })
    expect(disks[1]).toMatchObject({ mount: '/boot/efi', pct: 14 })
  })

  it('parses ss -tulpnH ports and flags 0.0.0.0 vs 127.0.0.1 exposure', () => {
    const sample = [
      'tcp LISTEN 0 511 127.0.0.1:47321 0.0.0.0:* users:(("electron",pid=123,fd=20))',
      'tcp LISTEN 0 128 0.0.0.0:22 0.0.0.0:* users:(("sshd",pid=456,fd=3))'
    ].join('\n')
    const ports = parseSecurityPorts(sample)
    expect(ports).toHaveLength(2)
    expect(ports[0]).toMatchObject({ port: 22, process: 'sshd', exposed: true })
    expect(ports[1]).toMatchObject({ port: 47321, process: 'electron', exposed: false })
  })

  it('keeps the laptop sections out of the shared Smart AI rows, in the Profile Home dropdowns (health and disk under My Computer, security under Security Center)', () => {
    const shared = SMART_ROWS.map((r) => r.id)
    for (const id of ['system-health', 'computer-storage', 'computer-security']) expect(shared).not.toContain(id)
    const ids = (slug: string): string[] => COMPUTER_GROUPS.find((g) => g.slug === slug)?.items.map((i) => i.id) ?? []
    expect(ids('my-computer')).toEqual(['computer-overview', 'system-health', 'computer-storage', 'computer-toolkit'])
    expect(ids('security-center')).toContain('computer-security')
    expect(COMPUTER_GROUPS.at(-1)?.slug).toBe('command-center')
  })
})
