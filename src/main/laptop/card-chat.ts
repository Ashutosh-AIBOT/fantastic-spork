import { slugOfCard } from '../../shared/profile-home'
import { ASHUTOSH_ID, personBySlug } from '../../voidsplan'
import { getPersonBrief } from '../people'
import { laptopAnswer, reportOf } from './answer'
import { readLaptopHealth } from './platform'
import { XOMNI_MISSION } from './mission'
import { retrieveCardXomniRag } from '../research/xomni-rag'

/** The direct answer of a Profile Home card's chat to a question about this laptop (a live reading, no AI), or null when the question is about something else. */
export async function smartCardReply(question: string): Promise<string | null> { return (await laptopAnswer(question))?.text ?? null }

/** What the AI is told about a Profile Home card: the user's complete profile context (goal, stages, bio, ways, targets, check-ins) and laptop health. */
export async function smartCardContext(projectId?: string): Promise<string> {
  let reading = ''; try { reading = reportOf(await readLaptopHealth()) } catch { /* the mission alone */ }
  let profileBrief = ''
  try {
    const slug = slugOfCard(projectId) ?? 'ashutosh'
    const person = personBySlug(slug)
    const personId = person?.id ?? ASHUTOSH_ID
    profileBrief = await getPersonBrief(personId)
  } catch { /* profile fallback */ }

  const profileSection = profileBrief ? `\n\n=== User Profile Card Context (Goal, Stages, Bio, Ways to Earn, Check-ins) ===\n${profileBrief}` : ''
  const readingSection = reading ? `\n\nLive reading of this laptop now:\n${reading}` : ''
  let ragSection = ''
  if (projectId) {
    try { ragSection = retrieveCardXomniRag(projectId, 'profile goal rules focus skills').snippet } catch { /* non-fatal */ }
  }
  return `${XOMNI_MISSION}\nThis is the Profile Home card. You have full access to the user's complete Profile card and this laptop. Answer questions about their life goals, stage progression, income ways, check-ins, and system status directly.${profileSection}${readingSection}${ragSection ? `\n\n${ragSection}` : ''}`
}
