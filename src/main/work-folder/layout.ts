import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join, resolve } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'

/**
 * The Desktop work folder (plan v4 §V): one tagged place for what the app and its agents collect and make. Live
 * databases stay in the app's own data folder (moving live SQLite files to the Desktop risks damage by sync and
 * backup tools); this folder gets readable exports, summaries, models, sealed archive packs and reports.
 * It never holds keys or tokens. Existing Desktop folders are never moved or deleted.
 */
export const WORK_DIRS = [
  ['00-inbox', 'Things to sort: downloads, notes. One landing place so the Desktop stays clean.'],
  ['10-opensource/_quarantine', 'Every fresh clone from GitHub lands here first. Nothing here is run or installed. The security scanner checks it; only a clean repo moves to a topic folder.'],
  ['10-opensource/ai-models', 'Cleared open-source repos about AI models.'],
  ['10-opensource/rag-search', 'Cleared open-source repos about search and RAG.'],
  ['10-opensource/scrapers', 'Cleared open-source scrapers.'],
  ['10-opensource/ui', 'Cleared open-source UI code.'],
  ['10-opensource/security', 'Cleared open-source security tools.'],
  ['10-opensource/tools', 'Other cleared open-source tools.'],
  ['20-collected', 'Readable exports of collected data, per card / site / month (JSON, CSV, Markdown). The live databases stay in the app data folder.'],
  ['30-summaries', 'Daily / weekly / monthly summaries of every level (Numbers, Story, For you) as Markdown: 30-summaries/<YYYY>/<MM>/<level>-<card>.md.'],
  ['40-models', 'The local AI model files and the llama.cpp runtime. Delete them (Settings → AI → Local model → Remove) to free the disk.'],
  ['50-archive-staging', 'Encrypted archive packs waiting for upload. Emptied after each verified upload. Never plain text.'],
  ['60-reports', 'Security scan reports and evaluation reports.'],
  ['90-scratch', 'Throwaway work. Safe to empty any time.']
] as const

export type WorkDir = (typeof WORK_DIRS)[number][0]

/** Schema of the `.cosmic-tag.json` next to anything placed in the work folder. */
export interface CosmicTag { what: string; from: string; when: string; why: string; card?: string; scan?: { at: string; clean: boolean; report?: string }; licence?: string }

export const defaultWorkRoot = (): string => join(homedir(), 'Desktop', 'Cosmic-Work')

/** The work folder root: the setting, else ~/Desktop/Cosmic-Work. */
export function workRoot(userData: string): string {
  try {
    const v = JSON.parse(readFileSync(join(userData, 'work-folder.json'), 'utf8')) as { root?: unknown }
    if (typeof v.root === 'string' && isAbsolute(v.root)) return resolve(v.root)
  } catch { /* default */ }
  return defaultWorkRoot()
}

export function setWorkRoot(userData: string, root: string): string {
  if (!isAbsolute(root)) throw new Error('The work folder must be a full path.')
  atomicWriteFileSync(join(userData, 'work-folder.json'), JSON.stringify({ root: resolve(root) }, null, 2), { mode: 0o600 })
  return resolve(root)
}

export const workPath = (userData: string, dir: WorkDir, ...rest: string[]): string => join(workRoot(userData), dir, ...rest)

const README = (dir: string, text: string): string => `# ${dir}\n\n${text}\n\nMade by Cosmic (plan v4 §V). Every item placed here has a \`.cosmic-tag.json\` saying what it is, where it came from, when, why, and for which card.\n`

/** Creates the folders and their READMEs (again = no change; an existing README is never overwritten). */
export function ensureWorkFolders(root: string): string[] {
  const made: string[] = []
  mkdirSync(root, { recursive: true, mode: 0o700 })
  const top = join(root, 'README.md')
  if (!existsSync(top)) atomicWriteFileSync(top, README('Cosmic-Work', WORK_DIRS.map(([d, t]) => `- \`${d}/\` — ${t}`).join('\n')), { mode: 0o600 })
  for (const [d, text] of WORK_DIRS) {
    const p = join(root, d)
    if (!existsSync(p)) { mkdirSync(p, { recursive: true, mode: 0o700 }); made.push(d) }
    const r = join(p, 'README.md')
    if (!existsSync(r)) atomicWriteFileSync(r, README(d, text), { mode: 0o600 })
  }
  return made
}

/** Where an item's tag lives: inside a folder item, next to a file item (`<file>.cosmic-tag.json`). */
export const tagFileOf = (itemPath: string): string => (existsSync(itemPath) && statSync(itemPath).isDirectory() ? join(itemPath, '.cosmic-tag.json') : `${itemPath}.cosmic-tag.json`)

/** Writes the tag file for an item placed in the work folder. */
export function writeTag(itemPath: string, tag: CosmicTag): void {
  atomicWriteFileSync(tagFileOf(itemPath), JSON.stringify(tag, null, 2), { mode: 0o600 })
}
