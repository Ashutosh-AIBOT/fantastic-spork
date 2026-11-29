const timers = new Map<string, ReturnType<typeof setTimeout>>()
/** Sends a copy of a card's chats to the main process (2.5 s after the last change), for the daily analysis and archive. A failed copy is never an error for the chat. */
export function mirrorChats(key: string, convs: readonly unknown[]): void {
  try {
    const api = window.api?.collections?.chatMirror; if (!api) return
    clearTimeout(timers.get(key))
    timers.set(key, setTimeout(() => { timers.delete(key); void api({ key, convs: [...convs] }).catch(() => undefined) }, 2500))
  } catch { /* a convenience */ }
}
