import type { DashboardProjectChatStatus } from '../../shared/dashboard-contract'

/** For the card that polls the chat status while it is open: a project that was deleted meanwhile is "no key", not an error (the app's log showed the same error every few minutes from a card left open on a deleted project). The service's own `status` stays strict. */
export async function statusOrNone(service: { status: (projectId: string) => Promise<DashboardProjectChatStatus> }, projectId: string): Promise<DashboardProjectChatStatus> {
  try { return await service.status(projectId) } catch (e) {
    if ((e as { code?: string })?.code === 'PROJECT_NOT_FOUND') return { hasKey: false, model: '', modelSource: 'none', keySource: 'none' }
    throw e
  }
}
