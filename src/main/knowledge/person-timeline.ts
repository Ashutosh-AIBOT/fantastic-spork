import { cleanText, hashOf, publishedOf } from './gates'
import type { InItem } from './store'

export interface ItemVersionRecord {
  v: number
  fetched_at: number
  content_hash: string
  title: string
  snippet: string
}

export interface RawTimelineInput extends InItem {
  personName?: string
  personSlug?: string
  firstSeenAt?: number | string
  lastSeenAt?: number | string
  itemVersions?: ItemVersionRecord[]
}

export interface NormalizedTimelineItem extends InItem {
  published_at: number
  published_conf: 'site' | 'fallback'
  first_seen_at: number
  last_seen_at: number
  item_versions: ItemVersionRecord[]
  entityTags: string[]
}

export interface PersonDossierInput {
  personName: string
  personSlug?: string
  sourceId: string
  siteId?: string
  url: string
  title: string
  summary: string
  publishedAt?: string | null
  fetchedAt?: string
  author?: string
  tag?: string
  history?: Array<{ fetchedAt: string; title: string; summary: string }>
}

/** Converts a person name or identifier into a clean lowercase slug. */
export function slugifyPerson(raw: string): string {
  return raw
    .replace(/^person:/i, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/** Returns a normalized `person:<slug>` entity tag, or null if empty. */
export function personEntityTag(raw: string | undefined | null): string | null {
  if (!raw) return null
  const slug = slugifyPerson(raw)
  return slug ? `person:${slug}` : null
}

const parseEpoch = (v: number | string | undefined, fallback: number): number => {
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) return Math.floor(v)
  if (typeof v === 'string' && v.trim()) {
    const t = Date.parse(v)
    if (Number.isFinite(t) && t > 0) return t
  }
  return fallback
}

/** Extracts `person:<slug>` entity tags from explicit person metadata, author, or leader-style source IDs. */
export function extractPersonTags(input: {
  personName?: string
  personSlug?: string
  author?: string
  sourceId?: string
  siteId?: string
  tag?: string
}): string[] {
  const tags = new Set<string>()
  const add = (candidate?: string | null): void => {
    const t = personEntityTag(candidate)
    if (t) tags.add(t)
  }

  if (input.personSlug) add(input.personSlug)
  if (input.personName) add(input.personName)

  if (input.tag) {
    for (const part of input.tag.split(',')) {
      const trimmed = part.trim()
      if (/^person:/i.test(trimmed)) add(trimmed)
    }
  }

  // Leader/person card sourceIds often look like `leader:elon-musk` or `person:sam-altman` or `dossier-sam-altman`
  for (const id of [input.sourceId, input.siteId]) {
    if (!id) continue
    const m = /^(?:leader|person|dossier)[:_-](.+)$/i.exec(id.trim())
    if (m?.[1]) add(m[1])
  }

  if (input.author && /^[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,3}$/.test(input.author.trim())) {
    add(input.author.trim())
  }

  return [...tags]
}

/**
 * Normalizes any scraped news item or person dossier item onto the dual-axis timeline:
 * - Event Time: `published_at`, `published_conf`
 * - System Time: `first_seen_at`, `last_seen_at`, `item_versions`
 * - Entity Tags: `person:<slug>` merged into `entityTags` and `tag`
 */
export function normalizeTimelineItem(raw: RawTimelineInput, now: () => number = Date.now): NormalizedTimelineItem {
  const fetchedMs = parseEpoch(raw.fetchedAt, now())
  const pub = publishedOf(raw.publishedAt, fetchedMs)
  const firstSeen = Math.min(fetchedMs, parseEpoch(raw.firstSeenAt, fetchedMs))
  const lastSeen = Math.max(firstSeen, parseEpoch(raw.lastSeenAt, fetchedMs))
  const title = cleanText(raw.title).slice(0, 500)
  const snippet = cleanText(raw.snippet).slice(0, 2000)
  const contentHash = hashOf(`${title}\n${snippet}`)

  const versions: ItemVersionRecord[] =
    raw.itemVersions && raw.itemVersions.length > 0
      ? raw.itemVersions.map((ver, idx) => ({
          v: ver.v || idx + 1,
          fetched_at: ver.fetched_at || fetchedMs,
          content_hash: ver.content_hash || hashOf(`${ver.title}\n${ver.snippet}`),
          title: cleanText(ver.title).slice(0, 500),
          snippet: cleanText(ver.snippet).slice(0, 2000)
        }))
      : [{ v: 1, fetched_at: fetchedMs, content_hash: contentHash, title, snippet }]

  const entityTags = extractPersonTags(raw)
  const existingTags = (raw.tag ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
  const mergedTagList = [...new Set([...existingTags, ...entityTags])]

  return {
    ...raw,
    title,
    snippet,
    fetchedAt: new Date(fetchedMs).toISOString(),
    publishedAt: raw.publishedAt ?? (pub.conf === 'site' ? new Date(pub.at).toISOString() : null),
    tag: mergedTagList.length ? mergedTagList.join(',') : raw.tag,
    published_at: pub.at,
    published_conf: pub.conf,
    first_seen_at: firstSeen,
    last_seen_at: lastSeen,
    item_versions: versions,
    entityTags
  }
}

/** Normalizes a person dossier + optional version history into a dual-axis `NormalizedTimelineItem`. */
export function normalizeDossierTimeline(dossier: PersonDossierInput, now: () => number = Date.now): NormalizedTimelineItem {
  const fetchedMs = parseEpoch(dossier.fetchedAt, now())
  const history = dossier.history ?? []
  const itemVersions: ItemVersionRecord[] = history.map((h, idx) => {
    const t = cleanText(h.title).slice(0, 500)
    const s = cleanText(h.summary).slice(0, 2000)
    return {
      v: idx + 1,
      fetched_at: parseEpoch(h.fetchedAt, fetchedMs),
      content_hash: hashOf(`${t}\n${s}`),
      title: t,
      snippet: s
    }
  })

  const firstSeen = itemVersions.length ? Math.min(...itemVersions.map((v) => v.fetched_at), fetchedMs) : fetchedMs
  const lastSeen = itemVersions.length ? Math.max(...itemVersions.map((v) => v.fetched_at), fetchedMs) : fetchedMs

  return normalizeTimelineItem(
    {
      title: dossier.title,
      url: dossier.url,
      publishedAt: dossier.publishedAt ?? null,
      snippet: dossier.summary,
      sourceId: dossier.sourceId,
      siteId: dossier.siteId ?? dossier.sourceId,
      hash: hashOf(`${dossier.url}\n${dossier.title}`),
      fetchedAt: new Date(fetchedMs).toISOString(),
      author: dossier.author ?? dossier.personName,
      tag: dossier.tag,
      personName: dossier.personName,
      personSlug: dossier.personSlug,
      firstSeenAt: firstSeen,
      lastSeenAt: lastSeen,
      ...(itemVersions.length ? { itemVersions } : {})
    },
    now
  )
}
