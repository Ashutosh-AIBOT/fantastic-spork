import { join } from 'node:path'
import type { DashboardProject } from '../../shared/dashboard-contract'
import { renderClipVideo, type ClipScene } from './video-render'

export interface ContentStudioDeps {
  userData: string
  searchKnowledge?: (query: string, limit: number) => Promise<unknown[]>
  listDesk?: (personId: string, limit: number) => Array<{ title: string; source?: string; url?: string; summary?: string }>
  aiProvider?: (projectId?: string) => Promise<{ chat: (messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>, opts?: { maxTokens?: number; temperature?: number }) => Promise<{ content: string }> } | null>
  saveWorkspace?: (item: { kind: string; title: string; icon: string; format: 'md'; body: string; pinTo: string[] }, by: string) => { ok: true; item: { id: string; title: string } } | { ok: false; error: string }
  recordWork?: (event: { cardId: string; kind: 'plan' | 'note'; title: string; detail?: string; status: 'done' }, source: string) => void
  renderClip?: typeof renderClipVideo
}

export interface ContentStudioInput {
  project: DashboardProject
  personId: string
  topic: string
  niche?: string
  format?: 'short' | 'landscape'
  createClip?: boolean
  by?: string
}

export interface ContentStudioResult {
  workspaceItemId: string
  title: string
  clipPath?: string
  trendingUsed: number
  scenes: number
  summary: string
}

interface ParsedPlan { title: string; hook: string; script: string; scenes: ClipScene[]; hashtags: string }

function parsePlanJson(raw: string, topic: string): ParsedPlan | null {
  const m = /\{[\s\S]*\}/.exec(raw)
  if (!m) return null
  try {
    const o = JSON.parse(m[0]) as Record<string, unknown>
    const scenesRaw = Array.isArray(o.scenes) ? o.scenes : []
    const scenes: ClipScene[] = scenesRaw
      .map((s): ClipScene | null => (s && typeof s === 'object' ? { heading: String((s as Record<string, unknown>).heading ?? '').trim(), caption: String((s as Record<string, unknown>).caption ?? '').trim(), durationSec: Number((s as Record<string, unknown>).durationSec) || 4 } : null))
      .filter((s): s is ClipScene => Boolean(s && s.heading && s.caption))
      .slice(0, 6)
    if (scenes.length === 0) return null
    return {
      title: String(o.title || topic).trim().slice(0, 76),
      hook: String(o.hook || scenes[0]!.heading).trim(),
      script: String(o.script || scenes.map((s) => `${s.heading}: ${s.caption}`).join('\n')).trim(),
      scenes,
      hashtags: String(o.hashtags || '').trim()
    }
  } catch { return null }
}

function fallbackPlan(topic: string, trends: string[]): ParsedPlan {
  const lead = trends[0] ? `Signal: ${trends[0].slice(0, 90)}` : `Deep dive on ${topic}`
  const scenes: ClipScene[] = [
    { heading: '01 · Hook', caption: `${topic} — why this matters right now`, durationSec: 4 },
    { heading: '02 · Trend Signal', caption: lead, durationSec: 5 },
    { heading: '03 · Core Insight', caption: `3 practical steps builders can apply today`, durationSec: 5 },
    { heading: '04 · Takeaway', caption: `Save this breakdown & build your system`, durationSec: 4 }
  ]
  return {
    title: `Video Plan: ${topic}`.slice(0, 76),
    hook: `Here is what is shifting right now in ${topic} — and how to use it before everyone else catches up.`,
    script: scenes.map((s) => `**${s.heading} (${s.durationSec}s):** ${s.caption}`).join('\n\n'),
    scenes,
    hashtags: '#tech #ai #builders #trends'
  }
}

/** Researches trending signals, generates an LLM video script/storyboard, pins it to the card workspace, and renders a .mp4 clip. */
export async function runContentStudio(input: ContentStudioInput, deps: ContentStudioDeps): Promise<ContentStudioResult> {
  const topic = input.topic.trim()
  if (!topic) throw new Error('Give a topic for the Content Creation studio.')
  const kRows = deps.searchKnowledge ? await deps.searchKnowledge(topic, 6).catch(() => []) : []
  const deskRows = deps.listDesk ? deps.listDesk(input.personId, 6) : []
  const trends: string[] = [
    ...kRows.map((r) => { const x = r as Record<string, unknown>; return `${String(x.title ?? '')}${x.site ? ` (${String(x.site)})` : ''}${x.url ? ` — ${String(x.url)}` : ''}`.trim() }),
    ...deskRows.map((d) => `${d.title}${d.source ? ` (${d.source})` : ''}${d.url ? ` — ${d.url}` : ''}`.trim())
  ].filter(Boolean).slice(0, 8)

  let plan: ParsedPlan | null = null
  const provider = deps.aiProvider ? await deps.aiProvider(input.project.id).catch(() => null) : null
  if (provider) {
    try {
      const sys = 'You are the Content Creation card AI producer. Return ONLY valid JSON: {"title":"<=70 chars","hook":"1-2 punchy lines","script":"full spoken narration","hashtags":"#tag1 #tag2","scenes":[{"heading":"short title","caption":"on-screen text <=100 chars","durationSec":4}]}. 3 to 5 scenes.'
      const user = `Topic: ${topic}\nNiche: ${input.niche || 'Tech, AI, Cybersecurity & Engineering'}\nFormat: ${input.format || 'short'}\nTrending signals:\n${trends.length ? trends.map((t, i) => `${i + 1}. ${t}`).join('\n') : '(none stored yet — use domain expertise)'}`
      const res = await provider.chat([{ role: 'system', content: sys }, { role: 'user', content: user }], { maxTokens: 900, temperature: 0.4 })
      plan = parsePlanJson(res.content, topic)
    } catch { /* fall back to deterministic plan */ }
  }
  const finalPlan = plan ?? fallbackPlan(topic, trends)

  let clipPath: string | undefined
  if (input.createClip !== false) {
    const renderer = deps.renderClip ?? renderClipVideo
    const outDir = join(deps.userData, 'content-studio', input.project.id)
    const rendered = await renderer({ outDir, slug: finalPlan.title, format: input.format, scenes: finalPlan.scenes })
    clipPath = rendered.path
  }

  const body = [
    `# ${finalPlan.title}`,
    '',
    `**Card:** ${input.project.name} (\`${input.project.id}\`) · **Format:** ${input.format || 'short'}${clipPath ? `\n**Rendered Clip:** \`${clipPath}\`` : ''}`,
    '',
    '## Hook',
    finalPlan.hook,
    '',
    '## Script',
    finalPlan.script,
    '',
    '## Clip Storyboard',
    ...finalPlan.scenes.map((s, idx) => `${idx + 1}. **${s.heading}** (${s.durationSec ?? 4}s) — ${s.caption}`),
    '',
    '## Trending Signals Used',
    ...(trends.length ? trends.map((t) => `- ${t}`) : ['- Generated from studio baseline (run scrapers for live web signals)']),
    finalPlan.hashtags ? `\n**Tags:** ${finalPlan.hashtags}` : ''
  ].filter(Boolean).join('\n')

  let workspaceItemId = ''
  if (deps.saveWorkspace) {
    const saved = deps.saveWorkspace({ kind: 'report', title: finalPlan.title, icon: '🎬', format: 'md', body, pinTo: [input.project.id] }, input.by || 'content-studio')
    if (saved.ok) workspaceItemId = saved.item.id
  }
  deps.recordWork?.({ cardId: input.project.id, kind: 'plan', title: `Content studio: ${finalPlan.title}`, detail: clipPath ? `Clip rendered: ${clipPath}` : `${finalPlan.scenes.length} scenes scripted`, status: 'done' }, 'content-studio')

  return {
    workspaceItemId,
    title: finalPlan.title,
    ...(clipPath ? { clipPath } : {}),
    trendingUsed: trends.length,
    scenes: finalPlan.scenes.length,
    summary: `Created "${finalPlan.title}" (${finalPlan.scenes.length} scenes, ${trends.length} trend signal(s))${clipPath ? ` and rendered MP4 clip at ${clipPath}` : ''}.`
  }
}
