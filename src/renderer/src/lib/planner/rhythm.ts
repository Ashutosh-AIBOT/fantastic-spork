/**
 * The daily rhythm (the automatic side of D1/D2/D4): five daily reminders on the card that open the right starter in Xomni.
 * They are ordinary card schedules (they show on "Schedules & checks", can be paused or removed there); each only reminds,
 * the plan itself still changes only when the owner clicks.
 */
export interface RhythmItem { key: string; time: string; title: string; note: string }
export const RHYTHM: readonly RhythmItem[] = [
  { key: 'plan', time: '08:00', title: 'Rhythm · Plan my day', note: 'Open Xomni → Goals → Plan my day' },
  { key: 'review-1', time: '12:00', title: 'Rhythm · Review my plan', note: 'Open Xomni → Goals → Review my plan' },
  { key: 'review-2', time: '15:00', title: 'Rhythm · Review my plan', note: 'Open Xomni → Goals → Review my plan' },
  { key: 'review-3', time: '18:00', title: 'Rhythm · Review my plan', note: 'Open Xomni → Goals → Review my plan' },
  { key: 'analysis', time: '21:00', title: 'Rhythm · Day analysis', note: 'Open Smart AI → Xomni stats and read tomorrow\'s improvements' }
]
const marker = (i: RhythmItem): string => `${i.title}@${i.time}`

/** Which rhythm items already exist among a card's daily schedules (same title and time). */
export function rhythmPresent(schedules: ReadonlyArray<{ title: string; cadence: { type: string; time?: string } }>): Set<string> {
  const have = new Set(schedules.filter((s) => s.cadence.type === 'daily').map((s) => `${s.title}@${s.cadence.time}`))
  return new Set(RHYTHM.filter((i) => have.has(marker(i))).map((i) => i.key))
}
export const rhythmMissing = (schedules: Parameters<typeof rhythmPresent>[0]): RhythmItem[] => { const p = rhythmPresent(schedules); return RHYTHM.filter((i) => !p.has(i.key)) }
