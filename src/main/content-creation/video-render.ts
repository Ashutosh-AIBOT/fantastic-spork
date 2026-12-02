import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { atomicWriteFile } from '../storage/atomic-write'

export interface ClipScene {
  heading: string
  caption: string
  durationSec?: number
}

export interface RenderClipInput {
  outDir: string
  slug: string
  format?: 'short' | 'landscape'
  scenes: readonly ClipScene[]
  signal?: AbortSignal
}

const FONT = '/usr/share/fonts/noto/NotoSerif-Regular.ttf'
const FALLBACK_FONT = '/usr/share/fonts/TTF/OpenSans-CondensedExtraBold.ttf'

function wrapLines(text: string, width: number): string {
  const words = text.replace(/\s+/g, ' ').trim().split(' ')
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    if (!cur) cur = w
    else if (cur.length + 1 + w.length <= width) cur += ` ${w}`
    else { lines.push(cur); cur = w }
  }
  if (cur) lines.push(cur)
  return lines.slice(0, 6).join('\n')
}

function escapePath(p: string): string {
  return p.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'")
}

/** Renders a multi-scene .mp4 storyboard clip locally with ffmpeg using per-scene textfiles. */
export async function renderClipVideo(input: RenderClipInput): Promise<{ path: string; durationSec: number; format: 'short' | 'landscape' }> {
  const format = input.format === 'landscape' ? 'landscape' : 'short'
  const size = format === 'short' ? '1080x1920' : '1920x1080'
  const scenes = input.scenes.length > 0 ? input.scenes : [{ heading: 'Draft Clip', caption: 'Generated in Content Creation Studio.', durationSec: 4 }]
  await mkdir(input.outDir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const safeSlug = input.slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'clip'
  const outPath = join(input.outDir, `${safeSlug}-${stamp}.mp4`)
  const tmpDir = join(input.outDir, `.tmp-${stamp}`)
  await mkdir(tmpDir, { recursive: true })
  const font = existsSync(FONT) ? FONT : existsSync(FALLBACK_FONT) ? FALLBACK_FONT : ''
  const fontOpt = font ? `fontfile='${escapePath(font)}':` : ''
  const wrapWidth = format === 'short' ? 30 : 48
  const headSize = format === 'short' ? 58 : 54
  const bodySize = format === 'short' ? 40 : 38

  let cursor = 0
  const filters: string[] = []
  try {
    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i]!
      const dur = Math.max(2, Math.min(20, Math.round(sc.durationSec ?? 4)))
      const start = cursor
      const end = cursor + dur
      cursor = end
      const headFile = join(tmpDir, `h${i}.txt`)
      const bodyFile = join(tmpDir, `b${i}.txt`)
      await atomicWriteFile(headFile, wrapLines(sc.heading, Math.max(20, wrapWidth - 6)))
      await atomicWriteFile(bodyFile, wrapLines(sc.caption, wrapWidth))
      const en = `between(t,${start},${end})`
      filters.push(`drawtext=${fontOpt}textfile='${escapePath(headFile)}':fontcolor=0xf28b50:fontsize=${headSize}:x=(w-text_w)/2:y=h*0.28:enable='${en}'`)
      filters.push(`drawtext=${fontOpt}textfile='${escapePath(bodyFile)}':fontcolor=0xf4f4f6:fontsize=${bodySize}:x=(w-text_w)/2:y=h*0.44:line_spacing=14:enable='${en}'`)
    }
    const args = [
      '-y', '-f', 'lavfi', '-i', `color=c=0x11131a:s=${size}:d=${cursor}:r=24`,
      '-vf', filters.join(','), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outPath
    ]
    await new Promise<void>((resolve, reject) => {
      execFile('ffmpeg', args, { timeout: 60_000, signal: input.signal }, (err, _stdout, stderr) => {
        if (err) reject(new Error(`ffmpeg failed: ${stderr?.slice(-300) || err.message}`))
        else resolve()
      })
    })
    return { path: outPath, durationSec: cursor, format }
  } finally {
    await rm(tmpDir, { recursive: true, force: true }).catch(() => undefined)
  }
}
