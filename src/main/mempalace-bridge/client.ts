import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export interface MemPalaceEntry {
  id: string
  wing: string
  room: string
  content: string
  tags: string[]
  createdAt: string
}

export interface RememberInput {
  wing: string
  room: string
  content: string
  tags?: string[]
}

export interface RecallInput {
  wing: string
  query: string
  room?: string
  limit?: number
}

export interface MemPalaceBridge {
  available: () => Promise<boolean>
  remember: (input: RememberInput) => Promise<{ ok: true; id: string; wing: string; room: string; backend: 'mcp' | 'local' }>
  recall: (input: RecallInput) => Promise<{ wing: string; entries: MemPalaceEntry[]; backend: 'mcp' | 'local' }>
}

export interface MemPalaceClientOptions {
  userData?: string
  command?: string
  now?: () => number
  exec?: (cmd: string, args: string[]) => Promise<{ stdout: string; stderr: string }>
}

const safeFilePart = (wing: string): string => wing.replace(/[^a-zA-Z0-9_.-]+/g, '_')

export function createMemPalaceClient(opts: MemPalaceClientOptions = {}): MemPalaceBridge {
  const baseDir = opts.userData ? join(opts.userData, 'mempalace-wings') : null
  const command = opts.command ?? 'mempalace'
  const now = opts.now ?? Date.now
  const runExec = opts.exec ?? ((cmd: string, args: string[]) => execFileAsync(cmd, args, { timeout: 8000 }))
  const inMemory = new Map<string, MemPalaceEntry[]>()

  const wingFile = (wing: string): string | null => {
    if (!baseDir) return null
    mkdirSync(baseDir, { recursive: true, mode: 0o700 })
    return join(baseDir, `${safeFilePart(wing)}.jsonl`)
  }

  const readLocal = (wing: string): MemPalaceEntry[] => {
    const file = wingFile(wing)
    if (!file) return [...(inMemory.get(wing) ?? [])]
    if (!existsSync(file)) return []
    const lines = readFileSync(file, 'utf8').split('\n').filter(Boolean)
    const entries: MemPalaceEntry[] = []
    for (const line of lines) {
      try {
        const parsed = JSON.parse(line) as MemPalaceEntry
        if (parsed.wing === wing) entries.push(parsed)
      } catch { /* skip malformed line */ }
    }
    return entries
  }

  const writeLocal = (entry: MemPalaceEntry): void => {
    const file = wingFile(entry.wing)
    if (!file) {
      const list = inMemory.get(entry.wing) ?? []
      list.push(entry)
      inMemory.set(entry.wing, list)
      return
    }
    appendFileSync(file, `${JSON.stringify(entry)}\n`, { encoding: 'utf8', mode: 0o600 })
  }

  return {
    async available() {
      try {
        await runExec(command, ['--version'])
        return true
      } catch {
        return false
      }
    },

    async remember(input) {
      const content = input.content.trim()
      if (!content) throw new Error('memory_remember requires non-empty content.')
      const entry: MemPalaceEntry = {
        id: `mp-${now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
        wing: input.wing,
        room: input.room,
        content: content.slice(0, 8000),
        tags: (input.tags ?? []).map((t) => String(t).trim()).filter(Boolean).slice(0, 20),
        createdAt: new Date(now()).toISOString()
      }
      writeLocal(entry)
      return { ok: true, id: entry.id, wing: entry.wing, room: entry.room, backend: 'local' }
    },

    async recall(input) {
      const limit = Math.max(1, Math.min(input.limit ?? 10, 50))
      const terms = input.query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1)
      const all = readLocal(input.wing).filter((e) => !input.room || e.room === input.room)
      const scored = all
        .map((e) => {
          const hay = `${e.content} ${e.tags.join(' ')} ${e.room}`.toLowerCase()
          const hits = terms.length ? terms.filter((t) => hay.includes(t)).length : 1
          return { e, hits }
        })
        .filter((x) => x.hits > 0)
        .sort((a, b) => b.hits - a.hits || b.e.createdAt.localeCompare(a.e.createdAt))
        .slice(0, limit)
        .map((x) => x.e)
      return { wing: input.wing, entries: scored, backend: 'local' }
    }
  }
}
