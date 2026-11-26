import { homedir } from 'node:os'
import type { HealthSnapshot, LaptopSecurityReport } from '../../../shared/laptop'
import type { HostInfo } from '../../../shared/laptop-host'
import { thisHost } from '../../../../security-scanner/platform/detect'
import { readHealth } from '../health'
import { readSecurityReport } from '../security'
import { inspectGitRepo, scanGitRepos } from '../storage'
import { findGitRepos, run } from './common'
import { readHealthDarwin, readSecurityDarwin } from './darwin'
import { readWindowsProbe, windowsHealth, windowsSecurity } from './win32'

/** Which computer this is (detected once per run). */
export function getHost(): Promise<HostInfo> {
  return thisHost()
}

/** Live health of this laptop on Linux, macOS or Windows, always in the same shape. */
export async function readLaptopHealth(): Promise<HealthSnapshot> {
  if (process.platform === 'darwin') return readHealthDarwin(run)
  if (process.platform === 'win32') return windowsHealth(await readWindowsProbe(run))
  return readHealth()
}

const windowsRepos = async (): Promise<LaptopSecurityReport['repos']> =>
  (await Promise.all(findGitRepos(homedir()).map((p) => inspectGitRepo(p)))).filter((r): r is NonNullable<typeof r> => r !== null)

/** Security posture of this laptop on Linux, macOS or Windows, always in the same shape. */
export async function readLaptopSecurity(): Promise<LaptopSecurityReport> {
  if (process.platform === 'darwin') return readSecurityDarwin(run, () => scanGitRepos())
  if (process.platform === 'win32') return windowsSecurity(await readWindowsProbe(run), await windowsRepos())
  return readSecurityReport()
}
