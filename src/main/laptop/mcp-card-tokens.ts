import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { atomicWriteFileSync } from '../storage/atomic-write'

/**
 * P15 per-card MCP tokens. A card's token lives only in `~/.cosmic-mcp-tokens/<hash of card id>.token` (mode 600),
 * which the MCP forwarder reads for `--card <id>`; the app never sends it to the page or a log. Rotating writes a
 * new one, so the old token stops working at once. The person's main token (~/.cosmic-mcp.token) keeps working.
 */
export const cardTokenDir = (home = homedir()): string => join(home, '.cosmic-mcp-tokens')
export const cardTokenFile = (cardId: string, home = homedir()): string => join(cardTokenDir(home), `${createHash('sha256').update(cardId).digest('hex').slice(0, 32)}.token`)

export function hasCardToken(cardId: string, home = homedir()): boolean {
  return existsSync(cardTokenFile(cardId, home))
}

/** Creates or replaces the card's token. Returns nothing: the token is read from its file by the forwarder only. */
export function rotateCardToken(cardId: string, home = homedir()): void {
  mkdirSync(cardTokenDir(home), { recursive: true, mode: 0o700 })
  atomicWriteFileSync(cardTokenFile(cardId, home), randomBytes(32).toString('hex'), { mode: 0o600 })
}

/** True when `token` is this card's current token (constant-time compare). */
export function checkCardToken(cardId: string, token: string, home = homedir()): boolean {
  let want = ''
  try { want = readFileSync(cardTokenFile(cardId, home), 'utf8').trim() } catch { return false }
  return want.length > 0 && token.length === want.length && timingSafeEqual(Buffer.from(token), Buffer.from(want))
}
