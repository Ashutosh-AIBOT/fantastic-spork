import type { LaptopSecurityReport, LaptopStorageReport } from '../../shared/laptop'

const gb = (b: number): string => `${(b / 1e9).toFixed(2)} GB`

function buildPrompt(kind: 'storage' | 'security', payload: LaptopStorageReport | LaptopSecurityReport): string {
  if (kind === 'storage') {
    const s = payload as LaptopStorageReport
    const disks = s.disks.map((d) => `${d.mount}: ${gb(d.used)} / ${gb(d.size)} (${d.pct}%)`).join('; ')
    const top = s.consumers.slice(0, 8).map((c) => `${c.label}: ${gb(c.bytes)}`).join('\n')
    const caches = s.caches.map((c) => `${c.label}: ${gb(c.bytes)}`).join(', ') || 'none'
    return [
      'Analyze this Linux laptop storage report and give 4-6 concise bullet-point recommendations.',
      `Disks: ${disks}`,
      `Top consumers:\n${top}`,
      `Downloads total: ${gb(s.totalDownloadsBytes)} (${s.downloads.length} top items)`,
      `Git repos: ${s.repos.length} repos totaling ${gb(s.totalReposBytes)}`,
      `Cleanable caches: ${caches} (total ${gb(s.totalCleanableBytes)})`
    ].join('\n\n')
  }
  const sec = payload as LaptopSecurityReport
  const exposed = sec.ports.filter((p) => p.exposed).map((p) => `${p.protocol}:${p.port} (${p.process})`).join(', ') || 'none'
  const local = sec.ports.filter((p) => !p.exposed).slice(0, 10).map((p) => `${p.port}/${p.process}`).join(', ')
  return [
    'Analyze this Linux laptop security & repository report and give 4-6 concise bullet-point recommendations.',
    `Exposed ports (0.0.0.0/::): ${exposed}`,
    `Localhost ports: ${local}`,
    `Firewall: ${sec.firewall.summary} | SSH: ${sec.sshStatus}`,
    `Failed services: ${sec.failedServices.map((f) => f.unit).join(', ') || 'none'}`,
    `Git repos: ${sec.repos.length} (${sec.repos.filter((r) => r.dirtyCount > 0).length} with uncommitted changes)`
  ].join('\n\n')
}

function fallbackSummary(kind: 'storage' | 'security', payload: LaptopStorageReport | LaptopSecurityReport): string {
  if (kind === 'storage') {
    const s = payload as LaptopStorageReport
    const top = s.consumers[0]
    return [
      '### 💾 Storage Analysis (Local Summary)',
      `- **Largest Space Consumer**: ${top ? `${top.label} (${gb(top.bytes)})` : 'N/A'}`,
      `- **Downloads**: ${gb(s.totalDownloadsBytes)} across ${s.downloads.length} top items.`,
      `- **Git Repositories**: ${s.repos.length} repos using ${gb(s.totalReposBytes)}.`,
      `- **Safe Cleanable Caches**: ${gb(s.totalCleanableBytes)} ready to reclaim with **Clean Safe Caches**.`
    ].join('\n')
  }
  const sec = payload as LaptopSecurityReport
  return [
    '### 🛡️ Security & Repo Audit (Local Summary)',
    ...sec.findings.map((f) => `- **${f.level.toUpperCase()}**: ${f.text}`),
    `- **Total Listening Ports**: ${sec.ports.length} (${sec.exposedCount} network-exposed, ${sec.localOnlyCount} localhost-only).`
  ].join('\n')
}

/** Analyzes laptop storage or security using NVIDIA NIM (`NVIDIA_NIM_API_KEY`), with local fallback. */
export async function analyzeLaptopWithNim(
  kind: 'storage' | 'security',
  payload: LaptopStorageReport | LaptopSecurityReport
): Promise<string> {
  const apiKey = process.env.NVIDIA_NIM_API_KEY?.trim()
  if (!apiKey) return fallbackSummary(kind, payload)

  const model = process.env.NVIDIA_NIM_MODEL_PRIMARY ?? 'nvidia/nemotron-3.5-super-vl-120b-a12b'
  const prompt = buildPrompt(kind, payload)
  try {
    const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: 'You are Xomni, a precise Linux systems & security engineer. Reply in clean markdown bullets.' },
          { role: 'user', content: prompt }
        ],
        max_tokens: 600,
        temperature: 0.2
      })
    })
    if (!res.ok) return fallbackSummary(kind, payload)
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> }
    return data.choices?.[0]?.message?.content?.trim() || fallbackSummary(kind, payload)
  } catch {
    return fallbackSummary(kind, payload)
  }
}
