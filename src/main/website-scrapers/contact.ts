import { CONTACT_ENV, scraperContact } from '../../shared/scraper-contact'

const FILE = 'contact.json'
const valid = (v: string): boolean => { try { scraperContact(v); return true } catch { return false } }

export interface ContactStatus { url: string; ok: boolean; source: 'setting' | 'env' | 'none' }

/** The contact URL the scrapers put in their User-Agent (sites can reach whoever runs them). The one saved in the app wins; else the environment variable. Nothing is read from a site until one is valid. */
export function createContact(io: { read(k: string): Promise<string | null>; write(k: string, t: string): Promise<void> }, env: string = process.env[CONTACT_ENV] ?? '') {
  let saved = ''
  return {
    async load(): Promise<void> { try { saved = String((JSON.parse((await io.read(FILE)) ?? '{}') as { url?: unknown }).url ?? '') } catch { saved = '' } },
    /** The valid address, or '' when there is none (the fetcher then refuses, with its own message). */
    value: (): string => (valid(saved) ? saved : valid(env) ? env : ''),
    status: (): ContactStatus => (valid(saved) ? { url: saved, ok: true, source: 'setting' } : valid(env) ? { url: env, ok: true, source: 'env' } : { url: saved, ok: false, source: 'none' }),
    async set(url: unknown): Promise<ContactStatus> {
      const v = String(url ?? '').trim()
      if (v !== '' && !valid(v)) throw new Error('That is not a real contact address. Use a web address that reaches you, like https://your.site/contact (not localhost or example.com).')
      saved = v; await io.write(FILE, JSON.stringify({ url: v })); return this.status()
    }
  }
}
export type Contact = ReturnType<typeof createContact>
