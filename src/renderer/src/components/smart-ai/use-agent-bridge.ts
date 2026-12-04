import { useEffect, useState } from 'react'
import type { AgentBridgeStatus } from '../../../../shared/laptop'

/** Live status of the A2A Bridge connecting Xomni to Hermes and OpenClaw. */
export function useAgentBridge(personId?: string, everyMs = 4000): {
  status: AgentBridgeStatus | null
  busy: boolean
  toggle: (agent: 'hermes' | 'openclaw', connected: boolean) => Promise<void>
  sync: () => Promise<void>
  registerMcp: (agent: 'hermes' | 'openclaw' | 'opencode', targetPersonId?: string, cardId?: string) => Promise<void>
} {
  const [status, setStatus] = useState<AgentBridgeStatus | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    const read = (): void => {
      void window.api?.collections?.agentBridgeStatus?.(personId).then((r) => {
        if (alive && r?.ok) setStatus(r.value)
      }).catch(() => undefined)
    }
    read()
    const t = setInterval(read, everyMs)
    return () => { alive = false; clearInterval(t) }
  }, [personId, everyMs])

  const toggle = async (agent: 'hermes' | 'openclaw', connected: boolean): Promise<void> => {
    setBusy(true)
    try {
      const r = await window.api?.collections?.agentBridgeSet?.(agent, connected, personId)
      if (r?.ok) setStatus(r.value)
    } finally {
      setBusy(false)
    }
  }

  const sync = async (): Promise<void> => {
    setBusy(true)
    try {
      const r = await window.api?.collections?.agentBridgeSync?.(personId)
      if (r?.ok) setStatus(r.value)
    } finally {
      setBusy(false)
    }
  }

  const registerMcp = async (agent: 'hermes' | 'openclaw' | 'opencode', targetPersonId = personId, cardId?: string): Promise<void> => {
    setBusy(true)
    try {
      const r = await (cardId
        ? window.api?.collections?.agentBridgeMcpRegister?.(agent, targetPersonId, cardId)
        : window.api?.collections?.agentBridgeMcpRegister?.(agent, targetPersonId))
      if (r?.ok) setStatus(r.value)
    } finally {
      setBusy(false)
    }
  }

  return { status, busy, toggle, sync, registerMcp }
}
