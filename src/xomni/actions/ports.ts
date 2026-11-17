import type {
  DashboardChatPage,
  DashboardChatQueryPayload,
  DashboardProject,
  DashboardSendMessagePayload,
  DashboardSendMessageResult
} from '../../shared/dashboard-contract'
import type { TraceOptions } from '../../shared/trace'

/** What actions need from the app. The shell passes real services; tests pass fakes. */
export interface ChatPort {
  loadMessages(q: DashboardChatQueryPayload): Promise<DashboardChatPage>
  sendMessage(p: DashboardSendMessagePayload): Promise<DashboardSendMessageResult>
  invalidateActivityCache(projectId?: string): void
}
export interface SyncPort {
  syncProject(projectId: string): Promise<{ newMessageCount?: number } | null | undefined | void>
}
export interface StorePort {
  listProjects(): Promise<DashboardProject[]>
  upsertProject?(input: { project: DashboardProject }): Promise<unknown>
}
export interface LogPort {
  project(projectId: string, level: 'debug' | 'info' | 'warn' | 'error', category: 'ai' | 'permission' | 'dispatch', message: string, meta?: unknown, cardName?: string): unknown
  error(message: string, meta?: unknown): unknown
}
export interface TracePort {
  run<T>(options: TraceOptions, fn: (signal: AbortSignal) => Promise<T>): Promise<T>
}
