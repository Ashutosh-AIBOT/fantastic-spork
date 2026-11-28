import { existsSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import type { RepoSpec, Version } from './types'

export interface PullDeps { git: (args: string[], cwd?: string) => Promise<string>; quarantineDir: string }
const OFFICIAL: Record<RepoSpec['name'], RegExp> = { 'open-connector': /^https:\/\/github\.com\/oomol-lab\/open-connector(\.git)?$/, 'public-apis': /^https:\/\/github\.com\/public-apis\/public-apis(\.git)?$/, 'awesome-mcp-servers': /^https:\/\/github\.com\/punkpeye\/awesome-mcp-servers(\.git)?$/ }

/** Shallow clone into `_quarantine/<name>-<sha>`. Nothing from the repo is run: no install, no build, no scripts (the git call itself is hook-free). Only the three known repos are accepted. */
export async function pullRepo(spec: RepoSpec, d: PullDeps): Promise<Version> {
  if (!OFFICIAL[spec.name]?.test(spec.url)) throw new Error('That repository is not one of the three the Toolbox follows.')
  const tmp = join(d.quarantineDir, `${spec.name}-incoming`); rmSync(tmp, { recursive: true, force: true })
  await d.git(['clone', '--depth', '1', '--no-tags', spec.url, tmp])
  const sha = (await d.git(['rev-parse', 'HEAD'], tmp)).trim()
  if (!/^[0-9a-f]{7,64}$/.test(sha)) { rmSync(tmp, { recursive: true, force: true }); throw new Error('Could not read the version of the download.') }
  const dir = join(d.quarantineDir, `${spec.name}-${sha.slice(0, 12)}`)
  if (existsSync(dir)) rmSync(tmp, { recursive: true, force: true }); else renameSync(tmp, dir)
  return { dir, sha }
}
