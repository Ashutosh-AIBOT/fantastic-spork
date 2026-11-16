import type { A2ARequest, A2AAddress } from '../../shared/a2a'

export interface ChildResult {
  status: 'ok' | 'denied' | 'error'
  result?: unknown
  reason?: string
}

/** What a suite's child agent does with a request. It must honour `signal` (cancel and deadline). */
export type ChildHandler = (request: A2ARequest, signal: AbortSignal) => Promise<ChildResult>

/** The child agents of this app, found by address (`slack@card:<cardId>`). */
export class ChildAgents {
  private readonly handlers = new Map<A2AAddress, ChildHandler>()

  /** Register a handler; returns a function that removes it. A second handler for the same address is refused. */
  register(address: A2AAddress, handler: ChildHandler): () => void {
    if (this.handlers.has(address)) throw new Error(`An agent is already registered at ${address}.`)
    this.handlers.set(address, handler)
    return () => { if (this.handlers.get(address) === handler) this.handlers.delete(address) }
  }

  get(address: A2AAddress): ChildHandler | undefined {
    return this.handlers.get(address)
  }

  /** Drop every agent of a card (card deleted or all its powers turned off). */
  removeCard(cardId: string): void {
    for (const address of [...this.handlers.keys()]) if (address.endsWith(`@card:${cardId}`)) this.handlers.delete(address)
  }

  addresses(): A2AAddress[] {
    return [...this.handlers.keys()]
  }
}
