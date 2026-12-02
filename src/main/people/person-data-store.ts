import { randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import { dirname } from 'node:path'
import type { EntryKind, PersonData, PersonEntry } from '../../shared/ipc-contract'
import { seedEntriesOf } from '../../shared/persons'
import { atomicWriteFile } from '../storage/atomic-write'

const KINDS: readonly EntryKind[] = ['target', 'wish', 'try', 'checkin']
const KEY = /^[A-Za-z0-9.:_-]{1,90}$/
const MAX_TEXT = 4000
const MAX_ENTRIES = 5000

const cleanData = (d: unknown): PersonEntry['data'] => {
  const out: PersonEntry['data'] = {}
  if (d && typeof d === 'object') for (const [k, v] of Object.entries(d as Record<string, unknown>)) {
    if (!KEY.test(k)) continue
    if (typeof v === 'string') out[k] = v.slice(0, MAX_TEXT); else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v; else if (typeof v === 'boolean') out[k] = v
  }
  return out
}

/** What each person has written on their Home page: answers to fields and a history (targets, wishes, tries, daily check-ins). One small file; the main process owns it so an AI agent can read it too. */
export class PersonDataStore {
  private cache: Record<string, PersonData> | null = null
  constructor(private readonly filePath: string, private readonly newId: () => string = randomUUID, private readonly now: () => string = () => new Date().toISOString(), private readonly seeds: (id: string) => PersonEntry[] = seedEntriesOf, private readonly onChanged?: (id: string) => void) {}
  /** A person nobody has written for yet starts with their hand-written history (if they have one); once anything is saved the history is theirs. */
  private cur(all: Record<string, PersonData>, id: string): PersonData { return all[id] ?? { values: {}, entries: this.seeds(id) } }

  private async load(): Promise<Record<string, PersonData>> {
    if (this.cache) return this.cache
    try { const raw = JSON.parse(await fs.readFile(this.filePath, 'utf8')) as Record<string, PersonData>; this.cache = raw && typeof raw === 'object' ? raw : {} } catch { this.cache = {} }
    return this.cache
  }
  private async save(all: Record<string, PersonData>, id: string): Promise<PersonData> {
    await fs.mkdir(dirname(this.filePath), { recursive: true }); await atomicWriteFile(this.filePath, JSON.stringify(all, null, 2)); this.cache = all
    this.onChanged?.(id)
    return this.cur(all, id)
  }
  private static id(personId: unknown): string { const s = String(personId ?? ''); if (!s || s.length > 100) throw new Error('No such person.'); return s }

  async get(personId: string): Promise<PersonData> { const id = PersonDataStore.id(personId); return this.cur(await this.load(), id) }

  async setValue(personId: string, key: string, value: string): Promise<PersonData> {
    const id = PersonDataStore.id(personId); if (!KEY.test(String(key))) throw new Error('Unknown field.')
    const all = await this.load(); const cur = this.cur(all, id); const values = { ...cur.values }
    const text = String(value ?? '').trim().slice(0, MAX_TEXT)
    if (text) values[key] = text; else delete values[key]
    return this.save({ ...all, [id]: { ...cur, values } }, id)
  }

  async addEntry(personId: string, entry: { kind: EntryKind; way?: string; data: PersonEntry['data'] }): Promise<PersonData> {
    const id = PersonDataStore.id(personId); if (!KINDS.includes(entry?.kind)) throw new Error('Unknown kind of entry.')
    const all = await this.load(); const cur = this.cur(all, id)
    if (cur.entries.length >= MAX_ENTRIES) throw new Error('The history is full.')
    const made: PersonEntry = { id: this.newId(), kind: entry.kind, at: this.now(), ...(entry.way && KEY.test(entry.way) ? { way: entry.way } : {}), data: cleanData(entry.data) }
    return this.save({ ...all, [id]: { ...cur, entries: [...cur.entries, made] } }, id)
  }

  async updateEntry(personId: string, entryId: string, patch: PersonEntry['data']): Promise<PersonData> {
    const id = PersonDataStore.id(personId); const all = await this.load(); const cur = this.cur(all, id)
    if (!cur.entries.some((e) => e.id === entryId)) throw new Error('No such entry.')
    return this.save({ ...all, [id]: { ...cur, entries: cur.entries.map((e) => (e.id === entryId ? { ...e, data: { ...e.data, ...cleanData(patch) } } : e)) } }, id)
  }

  async removeEntry(personId: string, entryId: string): Promise<PersonData> {
    const id = PersonDataStore.id(personId); const all = await this.load(); const cur = this.cur(all, id)
    return this.save({ ...all, [id]: { ...cur, entries: cur.entries.filter((e) => e.id !== entryId) } }, id)
  }
}
