import { laptopAnswer, reportOf } from './answer'
import { readHealth } from './health'
import { XOMNI_MISSION } from './mission'

/** The direct answer of a Profile Home card's chat to a question about this laptop (a live reading, no AI), or null when the question is about something else. */
export async function smartCardReply(question: string): Promise<string | null> { return (await laptopAnswer(question))?.text ?? null }

/** What the AI is told about a Profile Home card on every other question: the mission, and a live reading of this laptop to answer from. */
export async function smartCardContext(): Promise<string> {
  let reading = ''; try { reading = reportOf(await readHealth()) } catch { /* the mission alone */ }
  return `${XOMNI_MISSION}\nThis is the Profile Home card: you know this laptop and the agents on it (Hermes, Paperclip, OpenClaw). Answer from what you know; never say you have no information about this laptop.${reading ? `\n\nLive reading of this laptop now:\n${reading}` : ''}`
}
