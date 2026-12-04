import { slugOfCard } from '../../shared/profile-home'
import { ASHUTOSH_ID, personBySlug } from '../../voidsplan'
import { DeskStore } from '../knowledge-desk/store'
import { getPersonBrief } from '../people'
import { retrieveCardXomniRag } from '../research/xomni-rag'

/**
 * Builds bounded live context for real-time voice answers:
 * - Card Xomni RAG (guardrails, inherited skills, evening issues, focus priorities)
 * - Latest Knowledge Desk items (2-2.5h scraped news, important info, critical learning)
 * - Profile brief (life goal, 5 stages, income ways)
 */
export async function buildVoiceCardContext(
  userData: string,
  cardId: string | undefined,
  userQuery: string
): Promise<string> {
  const parts: string[] = []

  if (cardId) {
    try {
      const rag = retrieveCardXomniRag(cardId, userQuery || 'report news focus rules', { maxChars: 1100 })
      if (rag.snippet.trim()) parts.push(`=== Card Xomni Context ===\n${rag.snippet.trim()}`)
    } catch { /* non-fatal */ }
  }

  let personId = ASHUTOSH_ID
  try {
    const slug = slugOfCard(cardId) ?? 'ashutosh'
    personId = personBySlug(slug)?.id ?? ASHUTOSH_ID
  } catch { /* default owner */ }

  try {
    const desk = new DeskStore(userData)
    const items = desk.list(personId, { limit: 8 })
    if (items.length > 0) {
      const lines = items.map((it) => `- [${it.kind}] ${it.title}: ${it.summary.slice(0, 140)}`)
      parts.push(`=== Latest Desk News, Reports & Critical Learnings ===\n${lines.join('\n')}`)
    }
  } catch { /* non-fatal */ }

  if (/goal|stage|profile|report|plan|progress|earn|work/i.test(userQuery)) {
    try {
      const brief = await getPersonBrief(personId)
      if (brief.trim()) parts.push(`=== Profile Brief ===\n${brief.slice(0, 700)}`)
    } catch { /* non-fatal */ }
  }

  return parts.join('\n\n').slice(0, 2600)
}
