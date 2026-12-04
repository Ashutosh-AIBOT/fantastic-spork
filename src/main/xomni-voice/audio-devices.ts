import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export interface AudioOutputDevice {
  id: string
  label: string
  kind: 'buds' | 'speaker' | 'other'
  isDefault: boolean
}

export function classifySink(name: string, desc: string): 'buds' | 'speaker' | 'other' {
  const low = `${name} ${desc}`.toLowerCase()
  if (/bluez|headset|headphone|earbud|buds|airpod|bluetooth/.test(low)) return 'buds'
  if (/analog-stereo|speaker|hdmi|alsa_output/.test(low)) return 'speaker'
  return 'other'
}

/** Lists available PipeWire/PulseAudio output sinks (Bluetooth buds, laptop speakers, etc.). */
export async function listAudioOutputs(): Promise<AudioOutputDevice[]> {
  try {
    const [{ stdout: defOut }, { stdout: sinksOut }] = await Promise.all([
      execFileAsync('pactl', ['get-default-sink'], { timeout: 3000 }).catch(() => ({ stdout: '' })),
      execFileAsync('pactl', ['list', 'sinks'], { timeout: 3000 })
    ])
    const defName = defOut.trim()
    const blocks = sinksOut.split(/\n(?=Sink #)/)
    const devices: AudioOutputDevice[] = []
    for (const b of blocks) {
      const name = /^\s*Name:\s*(.+)$/m.exec(b)?.[1]?.trim()
      if (!name) continue
      const desc = /^\s*Description:\s*(.+)$/m.exec(b)?.[1]?.trim() || name
      const kind = classifySink(name, desc)
      devices.push({
        id: name,
        label: kind === 'buds' ? `🎧 ${desc}` : kind === 'speaker' ? `🔊 ${desc}` : desc,
        kind,
        isDefault: name === defName
      })
    }
    return devices
  } catch {
    return []
  }
}

async function moveAllInputsToSink(sinkId: string): Promise<void> {
  const { stdout: inputs } = await execFileAsync('pactl', ['list', 'short', 'sink-inputs'], { timeout: 3000 }).catch(() => ({ stdout: '' }))
  for (const line of inputs.split('\n')) {
    const idx = line.trim().split(/\s+/)[0]
    if (idx && /^\d+$/.test(idx)) {
      await execFileAsync('pactl', ['move-sink-input', idx, sinkId], { timeout: 2000 }).catch(() => undefined)
    }
  }
}

async function syncDefaultSourceForKind(kind: 'buds' | 'speaker' | 'other'): Promise<void> {
  if (kind === 'other') return
  const { stdout: sources } = await execFileAsync('pactl', ['list', 'short', 'sources'], { timeout: 2000 }).catch(() => ({ stdout: '' }))
  const names = sources.split('\n').map((l) => l.trim().split(/\s+/)[1]).filter((n): n is string => Boolean(n) && !n.endsWith('.monitor'))
  const srcMatch = kind === 'buds' ? names.find((n) => /bluez_input|headset/i.test(n)) : names.find((n) => /alsa_input/i.test(n))
  if (!srcMatch) return
  await execFileAsync('pactl', ['set-default-source', srcMatch], { timeout: 2000 }).catch(() => undefined)
  const { stdout: outs } = await execFileAsync('pactl', ['list', 'short', 'source-outputs'], { timeout: 2000 }).catch(() => ({ stdout: '' }))
  for (const line of outs.split('\n')) {
    const idx = line.trim().split(/\s+/)[0]
    if (idx && /^\d+$/.test(idx)) await execFileAsync('pactl', ['move-source-output', idx, srcMatch], { timeout: 2000 }).catch(() => undefined)
  }
}

/** Ensures all active Chromium/Cosmic PipeWire streams are routed to the current OS default sink (overrides stream-restore pinning). */
export async function syncStreamsToDefaultSink(): Promise<void> {
  try {
    const { stdout } = await execFileAsync('pactl', ['get-default-sink'], { timeout: 2000 })
    const defSink = stdout.trim()
    if (defSink) await moveAllInputsToSink(defSink)
  } catch { /* ignore when pactl is unavailable */ }
}

/** Switches default OS audio output sink (e.g. 'buds', 'speaker', or exact sink name) and moves active Chromium streams. */
export async function setAudioOutput(target: string): Promise<{ switched: boolean; device?: AudioOutputDevice }> {
  const devices = await listAudioOutputs()
  if (!devices.length) return { switched: false }
  const t = target.trim().toLowerCase()
  const match =
    devices.find((d) => d.id.toLowerCase() === t) ??
    (t === 'buds' || /bud|ear|head|blue/.test(t) ? devices.find((d) => d.kind === 'buds') : undefined) ??
    (t === 'speaker' || /speak|laptop/.test(t) ? devices.find((d) => d.kind === 'speaker') : undefined)
  if (!match) return { switched: false }

  try {
    await execFileAsync('pactl', ['set-default-sink', match.id], { timeout: 3000 })
    await moveAllInputsToSink(match.id)
    await syncDefaultSourceForKind(match.kind)
    return { switched: true, device: { ...match, isDefault: true } }
  } catch {
    return { switched: false }
  }
}
