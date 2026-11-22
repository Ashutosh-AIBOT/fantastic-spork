import { getJson, item, type Ctx, type Out } from './common'

/** Public conference calendars kept as data in the tech-conferences project: `confs:<topic>` (for example `confs:data`, `confs:security`, `confs:python`) for this year and the next. */
interface Conf { name: string; url: string; startDate: string; endDate?: string; city?: string; country?: string; online?: boolean; cfpUrl?: string; cfpEndDate?: string }
export async function readConfs(c: Ctx, topic: string): Promise<Out> {
  const year = new Date(c.now()).getUTCFullYear(); const out = []
  for (const y of [year, year + 1]) {
    const r = await getJson(c, `https://raw.githubusercontent.com/tech-conferences/conference-data/main/conferences/${y}/${topic}.json`); if (!r) continue; if ('blocked' in r) return { items: out, blocked: r.blocked }
    for (const k of r.json as Conf[]) out.push(item(c, ['conf', topic, k.name, k.startDate], { title: `${k.name} · ${k.startDate}${k.endDate && k.endDate !== k.startDate ? ` to ${k.endDate}` : ''} · ${k.online ? 'online' : [k.city, k.country].filter(Boolean).join(', ')}`, url: k.url, publishedAt: `${k.startDate}T00:00:00Z`, snippet: k.cfpEndDate ? `Call for papers until ${k.cfpEndDate}${k.cfpUrl ? `: ${k.cfpUrl}` : ''}` : '', tag: topic }))
  }
  return out
}
