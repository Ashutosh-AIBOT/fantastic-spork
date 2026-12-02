import { wordsOf } from './gates'

export type FieldDomain = 'security/cve' | 'markets/crypto' | 'leaders/geopolitics' | 'jobs' | 'tech' | 'general'

export interface FieldScoreInput {
  title: string
  snippet: string
  sourceId?: string
  siteId?: string
  tag?: string
  url?: string
  metricNum?: number | null
  rank?: number | null
  publishedConf?: string
}

export interface FieldScoreResult {
  domain: FieldDomain
  delta: number
  reasons: string[]
  tags: string[]
}

const CVE_RE = /\bCVE-\d{4}-\d{4,7}\b/i
const CVSS_RE = /\bCVSS(?:\s*v?\d(?:\.\d)?)?\s*[:=]?\s*([0-9]+(?:\.[0-9]+)?)\b/i
const PCT_MOVE_RE = /[+-]?\d+(?:\.\d+)?%/
const MONEY_RE = /\$\s?\d[\d,.]*(?:\s?[kmb])?\b/i
const VERSION_RE = /\bv\d+\.\d+(?:\.\d+)?\b/i

const DOMAIN_PATTERNS: ReadonlyArray<{ domain: Exclude<FieldDomain, 'general'>; re: RegExp }> = [
  {
    domain: 'security/cve',
    re: /\b(cve-\d{4}-\d+|cvss|0-day|zero-day|exploit|ransomware|vulnerability|advisory|cisa|nvd|rce|privilege escalation|breach|malware|poc)\b/i
  },
  {
    domain: 'markets/crypto',
    re: /\b(bitcoin|btc|ethereum|eth|solana|sol|crypto|defi|token|etf|fomc|cpi|fed|sec|nasdaq|s&p|ipo|earnings|market cap|liquidity|yield|rate cut|rate hike)\b/i
  },
  {
    domain: 'leaders/geopolitics',
    re: /\b(president|prime minister|chancellor|summit|treaty|sanctions|nato|united nations|parliament|election|diplomacy|tariff|ceasefire|ambassador|ministry|geopolitic)\b/i
  },
  {
    domain: 'jobs',
    re: /\b(hiring|job|career|salary|compensation|remote role|full-time|part-time|contract|apply now|openings|engineer wanted|developer wanted|intern|freelance)\b/i
  },
  {
    domain: 'tech',
    re: /\b(ai|llm|open[- ]source|github|arxiv|benchmark|typescript|python|rust|kernel|framework|sdk|api|release|changelog|model weights|compiler|database)\b/i
  }
]

const TAG_HINTS: ReadonlyArray<[RegExp, Exclude<FieldDomain, 'general'>]> = [
  [/\b(?:sec|security|cve|bounty|vuln|cyber)\b/i, 'security/cve'],
  [/\b(?:market|markets|crypto|trading|fin|finance|econ|stock|stocks)\b/i, 'markets/crypto'],
  [/\b(?:leader|leaders|politic|politics|geo|geopolitics|world|gov|diplom|diplomacy)\b/i, 'leaders/geopolitics'],
  [/\b(?:job|jobs|hire|hiring|career|work)\b/i, 'jobs'],
  [/\b(?:tech|dev|ai|code|soft|software|oss)\b/i, 'tech']
]

/** Infers the primary domain of an item from explicit tags/source hints and content. */
export function detectFieldDomain(input: Pick<FieldScoreInput, 'sourceId' | 'siteId' | 'tag' | 'title' | 'snippet' | 'url'>): FieldDomain {
  const hint = `${input.tag ?? ''} ${input.sourceId ?? ''} ${input.siteId ?? ''}`.replace(/[_:/-]+/g, ' ')
  for (const [re, domain] of TAG_HINTS) {
    if (re.test(hint)) return domain
  }
  const text = `${input.title ?? ''} ${input.snippet ?? ''} ${input.url ?? ''}`
  for (const { domain, re } of DOMAIN_PATTERNS) {
    if (re.test(text)) return domain
  }
  return 'general'
}

/**
 * Domain-specific importance delta in [-20, +30] with human-readable reasons and normalized domain tags.
 * Complements generic G5 signals (corroboration, metrics, rank, watchWords).
 */
export function scoreFieldCriteria(input: FieldScoreInput): FieldScoreResult {
  const domain = detectFieldDomain(input)
  const text = `${input.title} ${input.snippet}`
  let delta = 0
  const reasons: string[] = []
  const tags: string[] = domain === 'general' ? [] : [`domain:${domain}`]

  if (domain === 'security/cve') {
    const cve = CVE_RE.exec(text)?.[0]?.toUpperCase()
    if (cve) {
      delta += 16
      reasons.push(`${cve} identifier (+16)`)
      tags.push(`cve:${cve.toLowerCase()}`)
    }
    const cvssRaw = CVSS_RE.exec(text)?.[1]
    const cvss = cvssRaw ? Number(cvssRaw) : NaN
    if (Number.isFinite(cvss) && cvss >= 7.0) {
      delta += 12
      reasons.push(`high CVSS ${cvss} (+12)`)
    } else if (/\b(critical|0-day|zero-day|actively exploited|in the wild|rce)\b/i.test(text)) {
      delta += 12
      reasons.push('critical/active exploit signal (+12)')
    }
    if (/\b(patch|advisory|cisa|nvd|mitigation|fix released)\b/i.test(text)) {
      delta += 6
      reasons.push('official advisory/patch (+6)')
    }
  } else if (domain === 'markets/crypto') {
    if (/\b(fomc|cpi|fed|sec|etf|rate cut|rate hike|halving|treasury)\b/i.test(text)) {
      delta += 12
      reasons.push('macro/regulatory catalyst (+12)')
    }
    if (PCT_MOVE_RE.test(text) || MONEY_RE.test(text)) {
      delta += 10
      reasons.push('quantified price/volume move (+10)')
    }
    if (input.metricNum && input.metricNum >= 1000) {
      delta += 6
      reasons.push('high market engagement (+6)')
    }
  } else if (domain === 'leaders/geopolitics') {
    if (/\b(treaty|sanctions|ceasefire|summit|election|tariff|executive order|resolution)\b/i.test(text)) {
      delta += 12
      reasons.push('geopolitical action/policy (+12)')
    }
    if (/\b(nato|united nations|un|eu|white house|kremlin|parliament|ministry)\b/i.test(text)) {
      delta += 8
      reasons.push('state/institutional actor (+8)')
    }
    if (input.publishedConf === 'site') {
      delta += 4
      reasons.push('dated primary report (+4)')
    }
  } else if (domain === 'jobs') {
    if (MONEY_RE.test(text) || /\b(salary|compensation|equity|ote|stipend)\b/i.test(text)) {
      delta += 12
      reasons.push('explicit compensation (+12)')
    }
    if (/\b(remote|hybrid|full-time|contract|typescript|python|rust|go|react)\b/i.test(text)) {
      delta += 8
      reasons.push('clear role/stack details (+8)')
    }
    if (/\b(make money fast|no experience needed|guaranteed income|click here)\b/i.test(text)) {
      delta -= 18
      reasons.push('spammy job phrasing (−18)')
    }
  } else if (domain === 'tech') {
    if (/\b(release|changelog|open[- ]source|github|arxiv|benchmark|ga|weights)\b/i.test(text)) {
      delta += 12
      reasons.push('technical release/benchmark (+12)')
    }
    if (VERSION_RE.test(text) || wordsOf(text).length >= 8) {
      delta += 6
      reasons.push('concrete technical detail (+6)')
    }
  }

  return {
    domain,
    delta: Math.max(-20, Math.min(30, delta)),
    reasons,
    tags: [...new Set(tags)]
  }
}
