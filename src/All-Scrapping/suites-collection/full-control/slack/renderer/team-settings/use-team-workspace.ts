// State and actions of the "Our Slack" settings: load the connection, connect (picked workspace or token), disconnect.
import { useEffect, useState } from 'react'
import type {
  DashboardTeamWorkspace,
  DashboardTeamWorkspaceCandidate
} from '../../../../../../shared/dashboard-contract'

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

export function useTeamWorkspace() {
  const [workspace, setWorkspace] = useState<DashboardTeamWorkspace | null>(null)
  const [candidates, setCandidates] = useState<DashboardTeamWorkspaceCandidate[]>([])
  const [choice, setChoice] = useState('')
  const [manualToken, setManualToken] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [replacing, setReplacing] = useState(false)
  const [howToOpen, setHowToOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const [current, list] = await Promise.all([
          window.api.dashboard.getTeamWorkspace(),
          window.api.dashboard.listTeamWorkspaceCandidates()
        ])
        if (cancelled) return
        setWorkspace(current)
        setCandidates(list)
      } catch (err) {
        if (!cancelled) setError(errorText(err))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  async function connect(): Promise<void> {
    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      const selected = candidates.find((c) => c.teamId === choice)
      const next =
        selected !== undefined
          ? await window.api.dashboard.connectTeamWorkspace({
              source: 'oauth',
              profileId: selected.profileId,
              teamId: selected.teamId
            })
          : await window.api.dashboard.connectTeamWorkspace({
              source: 'manual',
              token: manualToken.trim()
            })
      setWorkspace(next)
      setManualToken('')
      setReplacing(false)
      setNotice('Connected. Each project can now choose its Our Slack channels.')
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function disconnect(): Promise<void> {
    setError(null)
    setNotice(null)
    setBusy(true)
    try {
      const next = await window.api.dashboard.clearTeamWorkspace()
      setWorkspace(next)
      setNotice('Disconnected. Stored messages are kept.')
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return {
    workspace, candidates, choice, setChoice, manualToken, setManualToken, showToken, setShowToken, replacing, setReplacing,
    howToOpen, setHowToOpen,
    loading, busy, error, setError, notice, setNotice, connect, disconnect
  }
}

export type TeamWorkspaceState = ReturnType<typeof useTeamWorkspace>
