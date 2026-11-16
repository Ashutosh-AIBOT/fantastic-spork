import type { AgentWorkRun } from './agentwork-store'

const MAX_RUNS = 50
const key = (projectId: string): string => `agentwork-runs:${projectId}`

/** Runs only (title, status, ids, error): never task text, prompts, cookies or events. */
export function loadRuns(projectId: string): AgentWorkRun[] {
  try {
    const raw = window.localStorage.getItem(key(projectId))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((r): r is AgentWorkRun => Boolean(r) && typeof r.id === 'string' && typeof r.title === 'string' && typeof r.startedAt === 'string')
      // A run that was "sending" when the app closed never reached the portal.
      .map((r) => (r.status === 'sending' ? { ...r, status: 'failed' as const, error: 'The app closed before the task was sent.' } : r))
      .slice(0, MAX_RUNS)
  } catch {
    return []
  }
}

export function saveRuns(projectId: string, runs: AgentWorkRun[]): void {
  try {
    const slim = runs.slice(0, MAX_RUNS).map(({ id, auditId, title, status, sessionId, error, startedAt }) => ({
      id,
      auditId,
      title,
      status,
      sessionId,
      error,
      startedAt
    }))
    window.localStorage.setItem(key(projectId), JSON.stringify(slim))
  } catch {
    /* storage unavailable: history simply is not kept */
  }
}
