import React, { useCallback, useEffect, useState } from 'react'
import { PageHeader } from '../../common/PageHeader'
import { useCurrentCard } from '../../../lib/activity/use-card-activity'

interface XomniFileMeta {
  name: string
  readOnlyForMcp: boolean
  appendOnlyForMcp: boolean
  exists: boolean
  sizeBytes: number
  updatedAt: string | null
  description: string
}

/** Xomni Workspace -> Agent Files: view & edit all Xomni/agent files for this card. */
export function WorkspaceFilesPage(): React.JSX.Element {
  const cardId = useCurrentCard((s) => s.ctx.cardId)
  const [files, setFiles] = useState<XomniFileMeta[]>([])
  const [selected, setSelected] = useState<string>('guardrails.md')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  const loadList = useCallback(async () => {
    const r = await window.api?.collections?.xomniFilesList?.(cardId)
    if (r?.ok && Array.isArray(r.value)) setFiles(r.value as XomniFileMeta[])
  }, [cardId])

  const loadFile = useCallback(async (filename: string) => {
    setSelected(filename)
    setMsg(null)
    const r = await window.api?.collections?.xomniFileRead?.({ cardId, filename })
    if (r?.ok) setContent(r.value.content)
  }, [cardId])

  useEffect(() => {
    void loadList()
    void loadFile('guardrails.md')
  }, [loadList, loadFile])

  const save = async (): Promise<void> => {
    setSaving(true)
    setMsg(null)
    const r = await window.api?.collections?.xomniFileWrite?.({ cardId, filename: selected, content })
    setSaving(false)
    if (r?.ok) {
      setMsg(`Saved ${selected} (${r.value.bytes} bytes).`)
      void loadList()
    } else {
      setMsg(r?.error ?? 'Save failed.')
    }
  }

  return (
    <div data-testid="workspace-files" className="u-text xs-page">
      <PageHeader icon={<span aria-hidden>📁</span>} title="Agent Files" subtitle={`All Xomni & agent files for ${cardId}. Core files are Read-Only to external MCP; mcp-suggestions.md is append-only for MCP.`} />

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 16 }}>
        <ul className="rc-list" style={{ margin: 0 }}>
          {files.map((f) => (
            <li
              key={f.name}
              className={`rc-ws${selected === f.name ? ' is-active' : ''}`}
              style={{ cursor: 'pointer', border: selected === f.name ? '1px solid currentColor' : undefined }}
              onClick={() => void loadFile(f.name)}
            >
              <span aria-hidden>{f.appendOnlyForMcp ? '📝' : '🔒'}</span>
              <span className="rc-main">
                <b>{f.name}</b>
                <small className="u-muted" style={{ display: 'block' }}>
                  {f.appendOnlyForMcp ? 'MCP Append-Only' : 'MCP Read-Only'} · {f.sizeBytes} B
                </small>
              </span>
            </li>
          ))}
        </ul>

        <div className="rc-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <b>{selected}</b>
            <button type="button" className="cx-mode on" disabled={saving} onClick={() => void save()}>
              {saving ? 'Saving…' : 'Save file'}
            </button>
          </div>
          <small className="u-muted">{files.find((f) => f.name === selected)?.description}</small>
          <textarea
            aria-label={`Edit ${selected}`}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={18}
            style={{ width: '100%', fontFamily: 'monospace', fontSize: 12, padding: 8 }}
          />
          {msg ? <small className="u-muted">{msg}</small> : null}
        </div>
      </div>
    </div>
  )
}
