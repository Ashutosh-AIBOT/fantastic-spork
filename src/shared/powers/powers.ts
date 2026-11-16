import type { CardPowers, PowerEntry, PowerState, PowerStatus } from './types'

export const NO_POWERS_MESSAGE =
  "This card has no powers yet, so I can't act on any website. Open Project settings, then Add Power."

export const powerMissingMessage = (name: string): string =>
  `Power not added: ${name}. Open Project settings, then Add Power.`

/**
 * A card is "gated" once it has a powers record (even an empty one). Cards created before powers
 * existed have none, so they keep working exactly as before until a power is added.
 */
export const isGated = (powers: CardPowers | undefined): boolean => powers !== undefined

export function isPowerOn(powers: CardPowers | undefined, suiteId: string): boolean {
  return !isGated(powers) || powers?.[suiteId]?.enabled === true
}

export function anyPowerOn(powers: CardPowers | undefined): boolean {
  return !isGated(powers) || Object.values(powers ?? {}).some((p) => p.enabled)
}

export function powerState(powers: CardPowers | undefined, suiteId: string): PowerState {
  const entry = powers?.[suiteId]
  return entry?.enabled ? entry.status : 'not-added'
}

/** Switch a power on or off. Returns a new record; the input is never changed. Turning on keeps the old status. */
export function setPower(powers: CardPowers | undefined, suiteId: string, enabled: boolean, now: Date): CardPowers {
  const current = powers?.[suiteId]
  const next: PowerEntry = enabled
    ? { enabled: true, addedAt: current?.addedAt ?? now.toISOString(), status: current?.status ?? 'added' }
    : { enabled: false, addedAt: current?.addedAt ?? now.toISOString(), status: 'added' }
  return { ...(powers ?? {}), [suiteId]: next }
}

/** Record how a switched-on power is doing. A power that is off is left alone. */
export function setPowerStatus(powers: CardPowers | undefined, suiteId: string, status: PowerStatus, reason?: string): CardPowers {
  const current = powers?.[suiteId]
  if (!powers || !current?.enabled) return powers ?? {}
  return { ...powers, [suiteId]: { ...current, status, ...(reason ? { reason } : { reason: undefined }) } }
}

/** The refusal to show when a power is off, or null when the action may go ahead. */
export function powerRefusal(powers: CardPowers | undefined, suiteId: string, suiteName: string): string | null {
  if (isPowerOn(powers, suiteId)) return null
  return anyPowerOn(powers) ? powerMissingMessage(suiteName) : NO_POWERS_MESSAGE
}
