import { execFile } from 'node:child_process'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { resumeFromFile, type ResumeText } from '../../All-Scrapping/suites-collection/jobportals-scrapper/naukri'
import { log } from '../logging'

const run = promisify(execFile)

/** The text of one resume file. PDFs are read with `pdftotext` (poppler); a text file is read as is. Empty when the file cannot be read. */
async function textOf(path: string): Promise<string> {
  try {
    if (/\.pdf$/i.test(path)) return (await run('pdftotext', ['-layout', path, '-'], { timeout: 20000, maxBuffer: 4_000_000 })).stdout
    if (/\.(txt|md)$/i.test(path)) return await readFile(path, 'utf8')
  } catch (err) { log.warn('naukri: could not read a resume', { file: path.split('/').pop(), error: String(err).slice(0, 120) }) }
  return ''
}

/** The person's resumes from their folder (the `resumeFolder` of job-profile.json): each real resume file with its text; cover letters and other files are skipped. */
export async function readResumes(userData: string): Promise<ResumeText[]> {
  try {
    const folder = (JSON.parse(await readFile(join(userData, 'job-profile.json'), 'utf8')) as { resumeFolder?: string }).resumeFolder
    if (!folder) return []
    const files = (await readdir(folder)).filter((f) => resumeFromFile(f))
    return (await Promise.all(files.map(async (file) => ({ file, text: await textOf(join(folder, file)) })))).filter((r) => r.text.trim())
  } catch { return [] }
}
