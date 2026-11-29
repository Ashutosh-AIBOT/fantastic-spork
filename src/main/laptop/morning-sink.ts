import type { MorningRoutineReport } from '../../shared/laptop-routine'

/** Where a finished morning report goes besides its file (the Report Centre's journal). Set by the app; empty in tests. */
let sink: ((r: MorningRoutineReport) => void) | null = null
export const setMorningSink = (fn: ((r: MorningRoutineReport) => void) | null): void => { sink = fn }
/** Never throws: the Report Centre must not stop the routine. */
export const emitMorning = (r: MorningRoutineReport): void => { try { sink?.(r) } catch { /* nothing to do */ } }
