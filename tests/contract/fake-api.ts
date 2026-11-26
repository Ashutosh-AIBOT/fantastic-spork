import { vi } from 'vitest'

/** Installs minimal window.api fakes so every card level (L1–L12) and project card type renders cleanly in jsdom. */
export function installFakeApi(): void {
  const ok = <T,>(value: T) => async () => ({ ok: true as const, value })
  const noop = async (): Promise<void> => undefined

  ;(window as unknown as { api: unknown }).api = {
    collections: {
      powersList: ok({ powers: [] }),
      powersSet: ok({ powers: [] }),
      scrapingView: ok({ groups: [], totalSites: 0, enabledSites: 0 }),
      agentInfo: ok({ scope: 'card', id: 'c1', name: 'Card', code: 'C31', workspace: 'WS', about: '', profiles: [], cards: [], history: [] }),
      agentTraces: ok([]),
      agentAsk: ok({ answer: 'ok', steps: [], ai: false, question: '' }),
      laptopStatus: ok({ platform: 'linux', arch: 'x64', cpuPct: 12, ramUsedGb: 4, ramTotalGb: 8, uptimeSec: 100 }),
      laptopStorage: ok({ totalGb: 500, freeGb: 100, usedPct: 80, repos: [], largeDirs: [] }),
      laptopSecurity: ok({ firewall: 'active', sshKeys: 1, issues: [] }),
      activityAppend: ok(1),
      activityRead: ok([]),
      activityCards: ok([]),
      activityCombined: ok([]),
      activityExport: ok('')
    },
    profiles: {
      setEmbedVisible: noop,
      clearCardSlackEmbed: noop,
      list: ok([])
    },
    dashboard: {
      getSnapshot: ok({ projects: [], lastUpdatedAt: new Date().toISOString(), syncState: 'idle' }),
      listSchedules: ok([]),
      getSchedules: async () => ({ nextSyncAtIso: null, state: 'idle' }),
      getProjectChatStatus: async () => ({ hasKey: false }),
      getProjectActivity: async () => ({ participants: [], channels: [], summary: [] }),
      onProjectChatEvent: () => () => undefined,
      onConfigChanged: () => () => undefined,
      onSchedulesChanged: () => () => undefined
    },
    app: {
      getSettings: vi.fn(async () => ({ sidebarLook: 'new-cosmic', baseAppLayout: 'standard' }))
    }
  }
}
