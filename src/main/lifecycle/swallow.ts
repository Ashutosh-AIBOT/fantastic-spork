import { log } from '../logging'

/**
 * For a best-effort step whose failure is fine: `catch (err) { ignoreError('where')(err) }`.
 * The error is not shown to the user but is written to the log at debug level, so "why did this
 * fall through?" can be answered. Never throws.
 */
export const ignoreError = (where: string) => (err: unknown): void => {
  try {
    log.debug(`ignored error in ${where}`, { error: err instanceof Error ? err.message : String(err) })
  } catch {
    /* logging must never break the caller */
  }
}
