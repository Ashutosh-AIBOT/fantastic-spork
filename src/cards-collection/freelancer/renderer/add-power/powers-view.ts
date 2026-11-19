import type { PowerState } from '../../../../shared/powers'

/** How each power state is worded and coloured on the Add Power page. */
export const STATE_LABEL: Record<PowerState, string> = {
  'not-added': 'Not added',
  added: 'Added',
  connecting: 'Connecting…',
  connected: 'Connected',
  degraded: 'Degraded',
  error: 'Error'
}

export type StateTone = 'off' | 'ok' | 'wait' | 'warn' | 'bad'

export const STATE_TONE: Record<PowerState, StateTone> = {
  'not-added': 'off', added: 'wait', connecting: 'wait', connected: 'ok', degraded: 'warn', error: 'bad'
}
