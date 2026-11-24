import { mkdir, readFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { createCountryService, type CountryData } from '../../All-Scrapping/countries-scrapper'
import { IpcChannels } from '../../shared/ipc-contract'
import { atomicWriteFile } from '../storage/atomic-write'
import { CountrySqliteStore } from '../storage/country-sqlite-store'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'

const TICK_MS = 15 * 60_000

/** Reads the 195 countries once a day (the World Bank, exchange rates, gold and silver) into one file each in the app's data folder, and answers the country screens. */
export function wireCountries(userData: string): void {
  const dir = join(userData, 'countries-scrapper')
  const dbPath = join(userData, 'dashboard', 'cosmic-cards.db')
  const sqliteStore = new CountrySqliteStore(dbPath)

  const io = {
    read: async (k: string): Promise<string | null> => {
      try {
        if (k.startsWith('countries/') && k.endsWith('.json')) {
          const code = basename(k, '.json').toUpperCase()
          const cached = sqliteStore.getByCode(code)
          if (cached) return JSON.stringify(cached)
        }
        return await readFile(join(dir, k), 'utf8')
      } catch {
        return null
      }
    },
    write: async (k: string, t: string): Promise<void> => {
      try {
        if (k.startsWith('countries/') && k.endsWith('.json')) {
          const parsed = JSON.parse(t) as CountryData
          sqliteStore.upsert(parsed)
        }
      } catch (err) {
        log.warn('Could not cache country into sqlite', { error: String(err) })
      }
      await mkdir(dirname(join(dir, k)), { recursive: true })
      await atomicWriteFile(join(dir, k), t)
    }
  }

  const get = async (url: string): Promise<string> => {
    const r = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Cosmic-Browser/1.0 (country dashboard)' } })
    if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`)
    return r.text()
  }

  const service = createCountryService({ io, get })
  const err = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })

  handleInvoke(IpcChannels.CollectionsCountryGet, async (code: string) => {
    try {
      const codeUpper = String(code ?? '').toUpperCase()
      const cached = sqliteStore.getByCode(codeUpper)
      if (cached) return { ok: true as const, value: cached }
      const v = await service.get(codeUpper)
      return v ? { ok: true as const, value: v } : { ok: false as const, error: 'That is not a country.' }
    } catch (e) {
      return err(e)
    }
  })

  handleInvoke(IpcChannels.CollectionsCountryRefresh, async () => {
    try {
      return { ok: true as const, value: await service.refresh() }
    } catch (e) {
      return err(e)
    }
  })

  const tick = (): void => {
    void service.tick().then((did) => {
      if (did) log.info('countries read')
    }).catch((e) => log.warn('countries not read', { error: String(e) }))
  }

  setTimeout(tick, 90_000)
  const timer = setInterval(tick, TICK_MS)
  timer?.unref()
}
