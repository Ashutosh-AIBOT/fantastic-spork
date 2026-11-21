import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export type LeaderKind = 'life' | 'money' | 'business' | 'study'
export interface LeaderEntry { year: number; kind: LeaderKind; title: string; source: string; note?: string }
export interface LeaderFact { kind: LeaderKind; title: string; source: string }
export interface LeaderPerson {
  name: string; role: string; country: string; wikidata: string; wikipedia: string | null; about: string; aboutSource: string | null
  handles: Record<string, string>; timeline: LeaderEntry[]; facts: LeaderFact[]
}
export interface LeaderField { key: string; title: string; about: string; people: Array<{ slug: string; name: string; role: string; country: string; domain: number }> }
export interface LeadersFile { fields: LeaderField[]; people: Record<string, LeaderPerson> }

/** The packaged app has the file beside its resources; in dev the project folder is used (same as the sources file). */
const candidates = [(process as NodeJS.Process & { resourcesPath?: string }).resourcesPath, process.cwd()].filter((r): r is string => Boolean(r)).map((r) => join(r, 'resources', 'world-leaders.json'))
const DEFAULT_FILE = candidates.find((f) => existsSync(f)) ?? candidates[0]!
const cache = new Map<string, LeadersFile>()
const read = (file: string): LeadersFile => { try { return JSON.parse(readFileSync(file, 'utf8')) as LeadersFile } catch { return { fields: [], people: {} } } }

/** Main-process only. The researched people, loaded once on first use (an empty file when nothing was researched yet). */
export function loadLeaders(file: string = DEFAULT_FILE): LeadersFile {
  let f = cache.get(file); if (!f) { f = read(file); cache.set(file, f) }
  return f
}
