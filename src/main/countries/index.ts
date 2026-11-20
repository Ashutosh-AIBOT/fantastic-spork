import { mkdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { createCountryService } from '../../All-Scrapping/countries-scrapper'
import { IpcChannels } from '../../shared/ipc-contract'
import { atomicWriteFile } from '../storage/atomic-write'
import { handleInvoke } from '../ipc/handle'
import { log } from '../logging'

const TICK_MS = 15 * 60_000

/** Reads the 195 countries once a day (the World Bank, exchange rates, gold and silver) into one file each in the app's data folder, and answers the country screens. */
export function wireCountries(userData: string): void {
  const dir = join(userData, 'countries-scrapper')
  const io = { read: async (k: string): Promise<string | null> => { try { return await readFile(join(dir, k), 'utf8') } catch { return null } }, write: async (k: string, t: string): Promise<void> => { await mkdir(dirname(join(dir, k)), { recursive: true }); await atomicWriteFile(join(dir, k), t) } }
  const get = async (url: string): Promise<string> => { const r = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Cosmic-Browser/1.0 (country dashboard)' } }); if (!r.ok) throw new Error(`${new URL(url).host} answered ${r.status}`); return r.text() }
  const service = createCountryService({ io, get })
  const err = (e: unknown): { ok: false; error: string } => ({ ok: false, error: e instanceof Error ? e.message : String(e) })
  handleInvoke(IpcChannels.CollectionsCountryGet, async (code: string) => { try { const v = await service.get(String(code ?? '').toUpperCase()); return v ? { ok: true as const, value: v } : { ok: false as const, error: 'That is not a country.' } } catch (e) { return err(e) } })
  handleInvoke(IpcChannels.CollectionsCountryRefresh, async () => { try { return { ok: true as const, value: await service.refresh() } } catch (e) { return err(e) } })
  const tick = (): void => { void service.tick().then((did) => { if (did) log.info('countries read') }).catch((e) => log.warn('countries not read', { error: String(e) })) }
  setTimeout(tick, 90_000); setInterval(tick, TICK_MS).unref?.()
}
