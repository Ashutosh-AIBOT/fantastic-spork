import { useCallback, useEffect } from 'react'
import { emptySlice, useAgentWorkStore, type ProjectSlice } from './agentwork-store'

const POLL_MS = 4000

/** Per-card AgentWork state plus actions. Checks the session on mount and polls running runs. */
export function useAgentWork(projectId: string): {
  slice: ProjectSlice
  recheck: () => Promise<void>
} {
  const slice = useAgentWorkStore((s) => s.byProject[projectId]) ?? emptySlice()
  const refreshStatus = useAgentWorkStore((s) => s.refreshStatus)
  const loadAgents = useAgentWorkStore((s) => s.loadAgents)
  const pollRun = useAgentWorkStore((s) => s.pollRun)

  const recheck = useCallback(async () => {
    await refreshStatus(projectId)
    if (useAgentWorkStore.getState().byProject[projectId]?.portal === 'ready') await loadAgents(projectId)
  }, [projectId, refreshStatus, loadAgents])

  useEffect(() => {
    void recheck()
  }, [recheck])

  const running = slice.runs.filter((r) => r.status === 'running' && r.sessionId).map((r) => r.id).join(',')
  useEffect(() => {
    if (!running) return
    const ids = running.split(',')
    const tick = (): void => ids.forEach((id) => void pollRun(projectId, id))
    tick()
    const timer = setInterval(tick, POLL_MS)
    return () => clearInterval(timer)
  }, [running, projectId, pollRun])

  return { slice, recheck }
}
