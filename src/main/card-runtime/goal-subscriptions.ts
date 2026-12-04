import { gateItem, interestOf } from '../../shared/desk'
import type { MyGoalsDocument } from '../../shared/my-goals'
import { detectFieldDomain, scoreFieldCriteria, type FieldDomain } from '../knowledge/field-criteria'
import { normalizeTimelineItem } from '../knowledge/person-timeline'
import type { InItem, KnowledgeStore } from '../knowledge/store'
import type { DeskStore } from '../knowledge-desk/store'
import type { MyGoalsStore } from '../people/my-goals-store'

export interface GoalScrapeSpec {
  id: string
  personId: string
  parent: 'WorldEScrapers'
  queries: string[]
  urls: string[]
  fieldCriteria: FieldDomain[]
  cadence: { timesPerDay: number; windowStartHour: number; windowEndHour: number }
  keywords: string[]
  updatedAt: number
}

export interface GoalSubscriptionDeps {
  goalsStore: Pick<MyGoalsStore, 'get'>
  knowledgeStore?: Pick<KnowledgeStore, 'ingest'> | null
  deskStore?: Pick<DeskStore, 'add'> | null
  registerChildJob?: (spec: GoalScrapeSpec) => void
  now?: () => number
}

const URL_RE = /https?:\/\/[^\s"'<>]+/gi

/** Derives a `GoalScrapeSpec` from a person's `MyGoalsDocument` active targets. */
export function deriveGoalScrapeSpec(personId: string, doc: MyGoalsDocument, now: () => number = Date.now): GoalScrapeSpec {
  const latest = doc.versions[doc.versions.length - 1]?.plan
  const ts = now()
  const d = new Date(ts)
  const monthNum = d.getMonth() + 1
  const todayIso = d.toISOString().slice(0, 10)

  const texts: string[] = []
  const urls = new Set<string>()
  let hasHighPriority = false

  const collect = (raw: string | undefined): void => {
    const s = (raw ?? '').trim()
    if (!s) return
    texts.push(s)
    for (const m of s.match(URL_RE) ?? []) urls.add(m.replace(/[),.;]+$/, ''))
  }

  if (latest) {
    collect(latest.yearTarget)
    for (const c of latest.successCriteria) collect(c)
    const activeMonth = latest.months.find((m) => m.month === monthNum) ?? latest.months.find((m) => m.target.trim().length > 0)
    if (activeMonth) {
      collect(activeMonth.target)
      for (const ms of activeMonth.milestones) collect(ms)
      for (const wk of activeMonth.weeks) {
        if (!wk.startDate || !wk.endDate || (todayIso >= wk.startDate && todayIso <= wk.endDate) || activeMonth.weeks.length === 1) {
          collect(wk.target)
          for (const deliv of wk.deliverables) collect(deliv)
          for (const day of wk.days) {
            if (!day.date || day.date === todayIso) {
              collect(day.objective)
              for (const pt of day.points) {
                if (!pt.done) {
                  collect(pt.text)
                  if (pt.priority === 'high') hasHighPriority = true
                }
              }
              for (const res of day.resources) collect(res)
            }
          }
        }
      }
    }
  }

  const queries = [...new Set(texts.map((t) => t.replace(URL_RE, '').trim()).filter((t) => t.length >= 4))].slice(0, 12)
  const domains = new Set<FieldDomain>()
  for (const q of queries) {
    const dom = detectFieldDomain({ title: q, snippet: '' })
    if (dom !== 'general') domains.add(dom)
  }
  if (!domains.size) domains.add('tech')

  const keywords = interestOf(queries.join(' '))
  const cadence = {
    timesPerDay: hasHighPriority ? 4 : queries.length > 0 ? 2 : 1,
    windowStartHour: 6,
    windowEndHour: 22
  }

  return {
    id: `goal:${personId}`,
    personId,
    parent: 'WorldEScrapers',
    queries,
    urls: [...urls].slice(0, 20),
    fieldCriteria: [...domains],
    cadence,
    keywords,
    updatedAt: ts
  }
}

/**
 * Watches Profile Home `MyGoalsStore` active targets, registers direct child jobs under `WorldEScrapers`,
 * writes world facts to `catalog.db`, and pushes high-relevance matches to that profile's `knowledge-desk`.
 */
export class GoalSubscriptions {
  private readonly specs = new Map<string, GoalScrapeSpec>()
  private timer: ReturnType<typeof setInterval> | null = null
  private readonly now: () => number

  constructor(private readonly deps: GoalSubscriptionDeps) {
    this.now = deps.now ?? Date.now
  }

  list(): GoalScrapeSpec[] {
    return [...this.specs.values()]
  }

  get(personId: string): GoalScrapeSpec | undefined {
    return this.specs.get(personId)
  }

  async syncPerson(personId: string): Promise<GoalScrapeSpec> {
    const doc = await this.deps.goalsStore.get(personId)
    const spec = deriveGoalScrapeSpec(personId, doc, this.now)
    this.specs.set(personId, spec)
    this.deps.registerChildJob?.(spec)
    return spec
  }

  async syncAll(personIds: readonly string[]): Promise<GoalScrapeSpec[]> {
    const out: GoalScrapeSpec[] = []
    for (const id of personIds) out.push(await this.syncPerson(id))
    return out
  }

  /** Writes scraped goal-matched items to `catalog.db` and pushes high-relevance hits to `knowledge-desk`. */
  ingestGoalFacts(personId: string, items: readonly InItem[]): { stored: number; pushedToDesk: number } {
    const spec = this.specs.get(personId)
    if (!items.length) return { stored: 0, pushedToDesk: 0 }

    const sourceId = `goal-scraper:${personId}`
    const normalized = items.map((item) =>
      normalizeTimelineItem(
        {
          ...item,
          sourceId: item.sourceId || sourceId,
          siteId: item.siteId || sourceId,
          tag: [item.tag, `goal:${personId}`].filter(Boolean).join(',')
        },
        this.now
      )
    )

    let stored = 0
    if (this.deps.knowledgeStore) {
      const res = this.deps.knowledgeStore.ingest(sourceId, normalized)
      stored = res.added + res.changed
    }

    let pushedToDesk = 0
    if (this.deps.deskStore && spec) {
      for (const item of normalized) {
        const gate = gateItem({ title: item.title, snippet: item.snippet }, spec.keywords)
        const field = scoreFieldCriteria({
          title: item.title,
          snippet: item.snippet,
          sourceId: item.sourceId,
          tag: item.tag,
          url: item.url
        })
        const combinedScore = Math.min(100, gate.score + Math.max(0, field.delta))
        const domainMatch = spec.fieldCriteria.includes(field.domain)
        if (gate.keep && (combinedScore >= 55 || (domainMatch && gate.kind !== 'news'))) {
          const added = this.deps.deskStore.add(
            personId,
            {
              kind: gate.kind === 'critical' ? 'critical' : 'important',
              title: item.title,
              summary: item.snippet,
              url: item.url,
              source: item.sourceId || sourceId,
              reason: `${gate.reason}${field.reasons.length ? `; ${field.reasons.slice(0, 2).join(', ')}` : ''}`,
              score: combinedScore,
              publishedAt: item.published_at
            },
            'goal-subscriptions'
          )
          if (added.ok) pushedToDesk++
        }
      }
    }

    return { stored, pushedToDesk }
  }

  watch(personIds: () => readonly string[], intervalMs = 5 * 60_000): void {
    this.stop()
    void this.syncAll(personIds()).catch(() => undefined)
    this.timer = setInterval(() => {
      void this.syncAll(personIds()).catch(() => undefined)
    }, intervalMs)
    this.timer.unref?.()
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }
}
