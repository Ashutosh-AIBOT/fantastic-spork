/** Agent-to-agent messages. The card agent (Xomni) asks; a suite's child agent acts. */
export type A2AStatus = 'ok' | 'denied' | 'error' | 'cancelled' | 'timeout'

/** `xomni@card:<cardId>` or `<suiteId>@card:<cardId>`. */
export type A2AAddress = string

export interface A2ARequest {
  id: string
  /** Correlation id shared by the request, its reply and every log line. */
  corr: string
  from: A2AAddress
  to: A2AAddress
  intent: string
  args: Record<string, unknown>
  /** Permission the receiver must hold, e.g. `send-messages`. */
  permission?: string
  deadlineMs: number
  createdAt: string
}

export interface A2AReply {
  corr: string
  from: A2AAddress
  to: A2AAddress
  status: A2AStatus
  result?: unknown
  reason?: string
  durationMs: number
}
