import { vi } from 'vitest'
import type { CardControlDeps } from '../../../src/main/card-control/deps'
import type { DashboardProject } from '../../../src/shared/dashboard-contract'
import type { PersonData } from '../../../src/shared/contracts/ipc/people-api'
import type { LogEntry } from '../../../src/shared/contracts/logs/logs'

export const project = (id: string, extra: Partial<DashboardProject> = {}): DashboardProject => ({
  id, name: id, clientName: '', profileId: 'p1', teamId: 't', appId: 'slack', tokenSource: 'manual', monitors: [], createdAt: '2026-01-01T00:00:00Z', cardType: 'freelance', ...extra
} as DashboardProject)

/** In-memory stand-ins for every store and laptop module the card tools use. */
export function fakeDeps(): { deps: CardControlDeps; data: Record<string, PersonData>; projects: DashboardProject[]; logs: LogEntry[] } {
  const data: Record<string, PersonData> = {}
  const protectedList: Array<{ path: string; reason: string }> = []
  let n = 0
  const cur = (id: string): PersonData => (data[id] ??= { values: {}, entries: [] })
  const projects: DashboardProject[] = [
    project('vp-ashutosh-card-freelance-1', { name: 'Acme' }),
    project('legacy-card', { name: 'Old card' }),
    project('vp-thiago-card-content-1', { name: 'Thiago’s', profileId: 'vp-thiago-p' }),
    project('vp-ashutosh-card-profilehome', { cardType: 'smart_ai' }),
    project('vp-ashutosh-card-sys', { system: true })
  ]
  const logs: LogEntry[] = [
    { id: '1', level: 'info', category: 'system', message: 'app started', ts: 't1' },
    { id: '2', level: 'info', category: 'sync', message: 'acme synced', ts: 't2', projectId: 'vp-ashutosh-card-freelance-1' },
    { id: '3', level: 'warn', category: 'sync', message: 'thiago synced', ts: 't3', projectId: 'vp-thiago-card-content-1' }
  ]
  const deps: CardControlDeps = {
    people: {
      get: async (id) => cur(id),
      setValue: async (id, k, v) => { const c = cur(id); if (v) c.values[k] = v; else delete c.values[k]; return c },
      addEntry: async (id, e) => { const c = cur(id); c.entries.push({ id: `e${++n}`, at: 'now', kind: e.kind, ...(e.way ? { way: e.way } : {}), data: e.data }); return c },
      updateEntry: async (id, eid, patch) => { const c = cur(id); const e = c.entries.find((x) => x.id === eid); if (!e) throw new Error('No such entry.'); e.data = { ...e.data, ...patch }; return c },
      removeEntry: async (id, eid) => { const c = cur(id); c.entries = c.entries.filter((x) => x.id !== eid); return c }
    },
    brief: async (id) => `brief of ${id}`,
    projects: {
      list: async () => projects.map((p) => ({ ...p })),
      upsert: vi.fn(async (p: DashboardProject) => { const i = projects.findIndex((x) => x.id === p.id); if (i < 0) projects.push(p); else projects[i] = p; return p }),
      remove: vi.fn(async (id: string) => { const i = projects.findIndex((x) => x.id === id); if (i >= 0) projects.splice(i, 1) })
    },
    activity: { read: (q) => [{ t: 1, kind: 'click', cardId: q.cardId, level: 'L12' }], cards: () => [{ cardId: 'vp-ashutosh-card-freelance-1', days: ['2026-11-26'], lastAt: 1, events: 3 }, { cardId: 'vp-thiago-card-content-1', days: [], lastAt: null, events: 1 }, { cardId: 'L1:the-void', days: [], lastAt: null, events: 2 }] },
    logs: { recent: (f) => logs.filter((e) => (!f.projectId || e.projectId === f.projectId) && (!f.level || f.level === 'all' || e.level === f.level)) },
    laptop: { host: async () => ({ os: 'linux', name: 'Arch Linux' }), toolkit: async (force) => ({ force }), health: async () => ({ cpu: 5 }), storage: async (force) => ({ force }), security: async () => ({ firewall: 'on' }), cleanCaches: vi.fn(async (t?: string[]) => ({ cleaned: t ?? 'all' })), analyze: async (k) => ({ k }) },
    security: {
      agentToolNames: ['inspect_network_socket'],
      scan: vi.fn(async (r) => ({ mode: r.mode })), categories: async () => [], categoryScan: async (r) => r, agentTool: async (t) => ({ t }),
      iocUpdate: async () => ({ ok: true }), infectedBranches: async () => [], sandboxList: () => [], sandboxRun: vi.fn(async (r) => r),
      sandboxPromote: vi.fn((id: string) => ({ promoted: id })), sandboxDiscard: vi.fn((id: string) => ({ discarded: id }))
    },
    workshop: {
      list: async () => [], discover: async () => [], setMode: (n, m) => ({ n, m }), sync: async (n) => ({ n }),
      cleanupPlan: async () => ({ repos: [] }), cleanupExecute: vi.fn(async (r) => r), morningReport: () => null, morningRun: async () => ({ ran: true }), timerStatus: async () => ({ installed: false })
    },
    protection: {
      list: () => protectedList, add: vi.fn((path: string, reason: string) => { const i = { path, reason }; protectedList.push(i); return i }),
      remove: vi.fn((path: string) => ({ removed: path })), check: (path) => (protectedList.some((i) => path.startsWith(i.path)) ? 'it is protected' : null),
      listTrash: () => [], restore: vi.fn((id: string) => ({ restored: id })), purge: vi.fn((ids?: readonly string[]) => [...(ids ?? [])])
    },
    agents: { status: async (id) => ({ id }), syncProfile: async (id) => ({ synced: id }) }
  }
  return { deps, data, projects, logs }
}
