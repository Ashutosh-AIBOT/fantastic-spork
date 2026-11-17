import { APP_IDS, type AppId } from '../contracts/profiles'

/**
 * Which platform a source/tab id belongs to, read from the id text (case-sensitive substring).
 * Checks run in APP_IDS order after the first id; the first id is the default when nothing matches.
 * `fallback` replaces that default (used to chain a second id).
 */
export function platformOfSourceId(id: string | null | undefined, fallback: AppId = APP_IDS[0]): AppId {
  const text = id ?? ''
  return APP_IDS.slice(1).find((p) => text.includes(p)) ?? fallback
}
