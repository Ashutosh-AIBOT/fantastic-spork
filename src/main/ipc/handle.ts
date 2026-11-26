import { ipcMain, type IpcMainInvokeEvent } from 'electron'
import { cardActivity } from '../card-activity'

function extractPayloadCardId(payload: unknown): string {
  if (payload && typeof payload === 'object') {
    const p = payload as Record<string, unknown>
    if (typeof p.projectId === 'string' && p.projectId) return p.projectId
    if (typeof p.cardId === 'string' && p.cardId) return p.cardId
  }
  return 'app'
}

export async function runTimedIpc<TPayload, TResult>(
  channel: string,
  payload: TPayload,
  handler: (payload: TPayload) => Promise<TResult> | TResult,
  logSink?: (ev: Record<string, unknown>) => void
): Promise<TResult> {
  const t0 = Date.now()
  const emitErr = (errObj: { name: string; message: string; code?: string; stack?: string }): void => {
    if (channel === 'activity:append') return
    const cardId = extractPayloadCardId(payload)
    const ev = {
      t: Date.now(),
      kind: 'error',
      cardId,
      level: cardId === 'app' ? 'app' : 'L12',
      source: { layer: 'main', method: `ipc ${channel}` },
      outcome: 'error',
      durationMs: Math.max(0, Date.now() - t0),
      error: errObj,
      detail: errObj.message
    }
    try {
      if (logSink) logSink(ev)
      else cardActivity()?.append([ev])
    } catch { /* logging must never fail IPC */ }
  }

  try {
    const res = await handler(payload)
    if (res && typeof res === 'object' && 'ok' in res && (res as { ok: unknown }).ok === false && 'error' in res) {
      emitErr({ name: 'IpcResultError', message: String((res as { error: unknown }).error) })
    }
    return res
  } catch (err) {
    const e = err instanceof Error ? err : new Error(String(err))
    emitErr({
      name: e.name || 'Error',
      message: e.message || String(err),
      ...(typeof (e as unknown as { code?: unknown }).code === 'string' ? { code: (e as unknown as { code: string }).code } : {}),
      ...(e.stack ? { stack: e.stack } : {})
    })
    throw err
  }
}

/**
 * Thin wrapper so domain modules never import ipcMain directly for registration
 * beyond this helper — keeps IPC wiring consistent.
 */
export function handleInvoke<TPayload, TResult>(
  channel: string,
  handler: (payload: TPayload) => Promise<TResult> | TResult
): void {
  ipcMain.handle(channel, async (_event, payload: TPayload) => runTimedIpc(channel, payload, handler))
}

/** Same as handleInvoke, for handlers that must reply only to the caller. */
export function handleInvokeWithEvent<TPayload, TResult>(
  channel: string,
  handler: (event: IpcMainInvokeEvent, payload: TPayload) => Promise<TResult> | TResult
): void {
  ipcMain.handle(channel, async (event, payload: TPayload) => runTimedIpc(channel, payload, (p) => handler(event, p)))
}
