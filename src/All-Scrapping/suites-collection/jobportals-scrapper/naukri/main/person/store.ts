import type { NaukriPerson } from '../../../../../../shared/ipc-contract'
import { buildPerson, type ResumeText } from './extract'

export interface PersonDeps {
  io: { read: (key: string) => Promise<string | null>; write: (key: string, text: string) => Promise<void> }
  /** The resumes, read from the person's folder (empty when it cannot be read). */
  resumes: () => Promise<ResumeText[]>
  years: () => Promise<number>
  now?: () => number
}

const FILE = 'naukri/person.json'
const EMPTY: NaukriPerson = { name: '', email: '', phone: '', headline: '', summary: '', skills: [], education: [], experienceYears: 0, resumes: [], answers: {}, updatedAt: null }
const label = (s: string): string => s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)

/** The person's profile and saved answers, kept in one local file. The profile is built from the resumes on first use and when refreshed; answers survive a refresh. */
export function createPersonStore(d: PersonDeps) {
  const now = (): string => new Date((d.now ?? Date.now)()).toISOString()
  const read = async (): Promise<NaukriPerson | null> => { try { return { ...EMPTY, ...(JSON.parse((await d.io.read(FILE)) ?? '') as NaukriPerson) } } catch { return null } }
  const save = async (p: NaukriPerson): Promise<NaukriPerson> => { await d.io.write(FILE, JSON.stringify(p)); return p }
  const refresh = async (): Promise<NaukriPerson> => save(buildPerson(await d.resumes(), await d.years(), { answers: (await read())?.answers ?? {} }, now()))
  return {
    async get(): Promise<NaukriPerson> { return (await read()) ?? refresh() },
    refresh,
    async setAnswer(key: string, value: string | null): Promise<NaukriPerson> {
      const p = (await read()) ?? (await refresh()); const k = label(key)
      if (!k) return p
      const answers = { ...p.answers }
      if (value === null || !value.trim()) delete answers[k]; else answers[k] = value.trim().slice(0, 400)
      return save({ ...p, answers })
    }
  }
}
export type PersonStore = ReturnType<typeof createPersonStore>
export { label as answerLabel }
