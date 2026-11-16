import { log } from '../logging'
import { createTraceHub, type TraceHub } from './hub'

/** The app-wide trace: every traced call lands here and in the normal log. */
export const traceHub: TraceHub = createTraceHub({
  log: (level, message, meta, category) => { log[level](message, meta, category) }
})
