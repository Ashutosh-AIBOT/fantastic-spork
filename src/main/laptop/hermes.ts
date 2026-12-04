import { askAcp, type AcpOptions } from './acp'

export interface HermesDeps { acp?: (m: string, o?: AcpOptions) => Promise<{ text: string; refused: string[] }>; oneshot: (m: string) => Promise<string>; acpOptions?: AcpOptions }
/**
 * Hermes answers over ACP (a real session: streaming, permissions refused, read-only) when its gateway is running; otherwise the one-shot chat
 * command answers, so the card never waits on a missing gateway. The reply says which way it came and what Hermes was refused.
 */
export async function askHermes(message: string, d: HermesDeps): Promise<{ text: string; via: 'acp' | 'oneshot'; note?: string }> {
  try {
    const r = await (d.acp ?? askAcp)(message, { timeoutMs: 120_000, ...(d.acpOptions ?? {}) })
    if (r.text) return { text: r.text, via: 'acp', note: r.refused.length ? `Hermes asked to ${r.refused.join(', ')} and was refused (read-only bridge).` : undefined }
  } catch (e) { return { text: await d.oneshot(message), via: 'oneshot', note: `ACP unavailable (${e instanceof Error ? e.message.slice(0, 120) : 'error'}); used the one-shot chat.` } }
  return { text: await d.oneshot(message), via: 'oneshot', note: 'ACP gave no text; used the one-shot chat.' }
}
