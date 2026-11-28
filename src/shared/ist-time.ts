/** Times shown to people are in IST (Asia/Kolkata, UTC+05:30, no daylight saving), 24-hour. Stored times stay epoch milliseconds. */
const OFFSET_MS = 19_800_000
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
const two = (n: number): string => String(n).padStart(2, '0')
const shifted = (ms: number): Date => new Date(ms + OFFSET_MS) // read with the UTC getters: they then give the IST wall clock

/** `28 Nov 2026` */
export const formatIstDate = (ms: number): string => { const d = shifted(ms); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` }
/** `16:42:05` */
export const formatIstClock = (ms: number): string => { const d = shifted(ms); return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())}` }
/** `28 Nov 2026, 16:42:05 IST` */
export const formatIst = (ms: number): string => `${formatIstDate(ms)}, ${formatIstClock(ms)} IST`
/** `2026-11-28`: the IST calendar day, for grouping and cache keys. */
export const istDayKey = (ms: number): string => { const d = shifted(ms); return `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}` }
