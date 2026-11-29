import React, { useEffect, useMemo, useRef } from 'react'
import { frameDoc } from '../../../../../shared/workspace-frame'
import { resolveBinding, type BindingData, type WorkItem } from '../../../../../shared/workspace'

/**
 * Shows an item in a sandboxed frame (scripts only: no network, no storage, no parent access). The page can ask for named app values;
 * only names in BINDINGS are answered, so an item reads real values and nothing else.
 */
export function WorkspaceFrame({ item, data }: { item: Pick<WorkItem, 'id' | 'title' | 'format' | 'body'>; data: BindingData }): React.JSX.Element {
  const ref = useRef<HTMLIFrameElement>(null)
  const latest = useRef(data); latest.current = data
  const doc = useMemo(() => { try { return frameDoc(item) } catch { return frameDoc({ ...item, format: 'md', body: 'This item could not be shown.' }) } }, [item.id, item.format, item.body, item.title])
  useEffect(() => {
    const on = (e: MessageEvent): void => {
      if (e.source !== ref.current?.contentWindow) return // only our own frame
      const m = e.data as { cosmic?: string; id?: number; key?: string } | null
      if (!m || m.cosmic !== 'get' || typeof m.key !== 'string' || typeof m.id !== 'number') return
      ref.current?.contentWindow?.postMessage({ cosmic: 'value', id: m.id, value: resolveBinding(m.key, latest.current) }, '*')
    }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [])
  return <iframe ref={ref} title={item.title} sandbox="allow-scripts" srcDoc={doc} data-testid="ws-frame" className="ws-frame" />
}
