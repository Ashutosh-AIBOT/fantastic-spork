import React, { useCallback, useEffect, useState } from 'react'
import { resolveRolePolicy } from '../../../shared/card-roles'
import { EngineSwitcher, readEngine, saveEngine, useCardChatControls, type EngineType } from '../../../renderer/src/components/agents'
import { RightSidebarComputerUse } from '../../../renderer/src/components/smart-ai'

type CodingController = 'Xomni' | 'Hermes' | 'OpenClaw'
const toEngine = (c?: string): EngineType => (c === 'Hermes' ? 'hermes' : c === 'OpenClaw' ? 'openclaw' : 'xomni')
const toController = (e: EngineType): CodingController => (e === 'hermes' ? 'Hermes' : e === 'openclaw' ? 'OpenClaw' : 'Xomni')

/** L12 Right Sidebar coding controls: EngineSwitcher (Xomni/Hermes/OpenClaw) + Computer Use toggle synced via IPC/goals. */
export function FreelancerRightControls({
  projectId,
  projectName,
  cardType
}: {
  projectId: string
  projectName?: string
  cardType?: string
}): React.JSX.Element {
  const effectiveType = cardType ?? 'freelancer'
  const canUseCua = resolveRolePolicy({ id: projectId, level: 'L12', cardType: effectiveType }).canUseComputerUse
  const entry = useCardChatControls((s) => s.byId[projectId])
  const setEntry = useCardChatControls((s) => s.setEntry)
  const [controller, setController] = useState<CodingController | null>(null)
  const api = window.api?.collections

  const load = useCallback(async () => {
    const r = await api?.freelancerGoalsGet?.({ cardId: projectId })
    if (r?.ok && r.value && typeof r.value === 'object') {
      const cur = (r.value as { current?: { activeController?: CodingController } | null }).current
      if (cur?.activeController) {
        setController(cur.activeController)
        const eng = toEngine(cur.activeController)
        saveEngine(projectId, eng)
        setEntry(projectId, { engine: eng })
      }
    }
  }, [api, projectId, setEntry])

  useEffect(() => {
    void load()
    const t = setInterval(() => void load(), 3500)
    const onSync = (ev: Event): void => {
      const detail = (ev as CustomEvent<{ cardId?: string; controller?: CodingController }>).detail
      if (!detail?.cardId || detail.cardId === projectId) {
        if (detail?.controller) setController(detail.controller)
        void load()
      }
    }
    window.addEventListener('cosmic:freelancer-controller-sync', onSync)
    return () => { clearInterval(t); window.removeEventListener('cosmic:freelancer-controller-sync', onSync) }
  }, [load, projectId])

  const currentEngine: EngineType = controller ? toEngine(controller) : (entry?.engine ?? readEngine(projectId, 'xomni'))

  const onSelectEngine = async (eng: EngineType): Promise<void> => {
    saveEngine(projectId, eng)
    setEntry(projectId, { engine: eng })
    if (eng === 'xomni' || eng === 'hermes' || eng === 'openclaw') {
      const nextCtrl = toController(eng)
      setController(nextCtrl)
      try {
        await api?.freelancerGoalsHandover?.({ cardId: projectId, controller: nextCtrl })
      } catch { /* goals may not be initialized yet */ }
      window.dispatchEvent(new CustomEvent('cosmic:freelancer-controller-sync', { detail: { cardId: projectId, controller: nextCtrl } }))
    }
  }

  return (
    <div data-testid="freelancer-right-controls" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '8px 10px', borderBottom: '1px solid var(--border-subtle)' }}>
      <EngineSwitcher currentEngine={currentEngine} primaryName="Xomni" onSelectEngine={(e) => void onSelectEngine(e)} />
      {canUseCua ? <RightSidebarComputerUse id={projectId} title={projectName} level="L12" cardType={effectiveType} /> : null}
    </div>
  )
}
