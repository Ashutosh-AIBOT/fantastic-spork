import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { rankJobs, type MatchProfile } from '../../suites-collection/jobportals-scrapper/shared-jobportal'
import { parseSearch } from '../../suites-collection/jobportals-scrapper/job-engine'
import type { JobItem } from '../../suites-collection/website-scrapers/shared-website-scraper'
import { atomicWriteFile } from '../storage/atomic-write'
import { log } from '../logging'
import { createBrowserHttp, partitionForTab } from './browser-http'

interface JobProfileFile { match: MatchProfile; searches: string[]; pagesPerSearch: number; top: number }

const url = (slug: string, page: number): string => `https://www.naukri.com/${slug}-jobs${page > 1 ? `-${page}` : ''}?jobAge=1&sort=f&experience=1`

/**
 * One search run on Naukri for the person's own profile (`job-profile.json` in the app data folder): the newest jobs for each search word,
 * scored against the profile, best first. Written to `job-runs/naukri-<time>.json`. Read-only; slow; stops at a bot check.
 */
export async function runNaukriSearch(userData: string): Promise<void> {
  const cfg = JSON.parse(await readFile(join(userData, 'job-profile.json'), 'utf8')) as JobProfileFile
  const http = createBrowserHttp(() => partitionForTab(userData, 'naukri', 'persist:scraper-naukri'))
  const all = new Map<string, JobItem>()
  let blocked: string | null = null
  for (const slug of cfg.searches) {
    for (let page = 1; page <= cfg.pagesPerSearch && !blocked; page += 1) {
      const res = await http.get(url(slug, page), { timeoutMs: 45000 })
      if (res.status === 403) { blocked = `check shown on ${slug} page ${page}`; break }
      const jobs = parseSearch(res.body, 'naukri', 'naukri', Date.now)
      jobs.forEach((j) => all.set(j.hash, j))
      log.info('job-run page', { slug, page, found: jobs.length, total: all.size })
    }
  }
  const ranked = rankJobs([...all.values()], cfg.match).slice(0, cfg.top)
  await mkdir(join(userData, 'job-runs'), { recursive: true })
  const file = join(userData, 'job-runs', `naukri-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
  await atomicWriteFile(file, JSON.stringify({ at: new Date().toISOString(), blocked, scanned: all.size, picked: ranked.length, jobs: ranked }, null, 2))
  log.info('job-run done', { file, scanned: all.size, picked: ranked.length, blocked })
}
