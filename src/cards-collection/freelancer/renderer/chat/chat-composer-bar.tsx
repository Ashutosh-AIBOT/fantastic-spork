import React from 'react'
import type {
  AutoReplyPersona,
  AutoReplyPolicy,
  ProjectSource,
  ProjectSourceChannel
} from '../../../../shared/dashboard-contract'
import ComposerAutocompletePopover, { AutocompleteItem } from '../ComposerAutocompletePopover'
import { useDashboardStore } from '../../../../renderer/src/hooks/useDashboard'
import { extractDirectSendText, isSlashCommandOrExplicitDispatch } from './chat-helpers'

export interface ChatComposerBarProps {
  /** The card this composer belongs to; its powers decide which `@` platforms are offered. */
  projectId?: string
  mode: string
  socialSource?: ProjectSource | null
  sources?: ProjectSource[]
  activeChannel: ProjectSourceChannel | null
  activeChanDisplay: { symbol: string; cleanName: string; fullName: string; isDm: boolean } | null
  masterPolicy: AutoReplyPolicy
  masterPersona: AutoReplyPersona
  onUpdatePolicy: (policy: AutoReplyPolicy) => void
  onUpdatePersona: (persona: AutoReplyPersona) => void
  draft: string
  composerRef: React.RefObject<HTMLTextAreaElement | null>
  composingRef: React.MutableRefObject<boolean>
  autocompleteTrigger: '@' | '#' | '/' | null
  setAutocompleteTrigger: (trigger: '@' | '#' | '/' | null) => void
  autocompleteQuery: string
  allAvailableChannels: (ProjectSourceChannel & { platform?: string; workspaceName?: string })[]
  onSelectAutocomplete: (item: AutocompleteItem) => void
  onDraftChange: (text: string) => void
  onComposerKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void
  keyMissing: boolean
  streaming: boolean
  sendingReply: boolean
  stopping: boolean
  onStop: () => void
  onSend: () => void
  onSendDirectPlatformReply: (textOverride?: string) => void
  platformName: string
  liveMessage: string
}

export const ChatComposerBar: React.FC<ChatComposerBarProps> = ({
  projectId,
  mode,
  socialSource,
  sources,
  activeChannel,
  activeChanDisplay,
  masterPolicy,
  masterPersona,
  onUpdatePolicy,
  onUpdatePersona,
  draft,
  composerRef,
  composingRef,
  autocompleteTrigger,
  setAutocompleteTrigger,
  autocompleteQuery,
  allAvailableChannels,
  onSelectAutocomplete,
  onDraftChange,
  onComposerKeyDown,
  keyMissing,
  streaming,
  sendingReply,
  stopping,
  onStop,
  onSend,
  onSendDirectPlatformReply,
  platformName,
  liveMessage
}) => {
  const powers = useDashboardStore((s) => s.snapshot?.projects.find((p) => p.project.id === projectId)?.project.powers)
  const canSend =
    !streaming &&
    !sendingReply &&
    draft.trim().length > 0 &&
    (activeChannel ? true : !keyMissing)

  return (
    <>
      {mode === 'project' || socialSource || activeChannel ? (
        <div
          className="chat-composer-mode-bar"
          style={{ justifyContent: 'flex-end', padding: '4px 10px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 650 }}>Auto-Reply:</span>
              <select
                aria-label="Auto-Reply Policy"
                value={
                  mode === 'project'
                    ? masterPolicy
                    : activeChannel?.autoReplyPolicy || (activeChannel?.autoReply ? 'mention_dm' : 'disabled')
                }
                onChange={(e) => onUpdatePolicy(e.target.value as AutoReplyPolicy)}
                style={{
                  background: 'var(--border)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: 4,
                  color: 'var(--text-secondary)',
                  fontSize: 10,
                  fontWeight: 600,
                  padding: '2px 6px',
                  cursor: 'pointer',
                  outline: 'none'
                }}
              >
                <option value="disabled" style={{ background: 'var(--surface-1)', color: 'var(--text-muted)' }}>🛑 No Auto-Reply</option>
                <option value="all" style={{ background: 'var(--surface-1)', color: 'var(--success)' }}>⚡ Reply to All</option>
                <option value="needs_reply" style={{ background: 'var(--surface-1)', color: 'var(--info)' }}>🧠 Smart Needs-Reply</option>
                <option value="task_only" style={{ background: 'var(--surface-1)', color: 'var(--warning)' }}>📋 Task &amp; Project Only</option>
                <option value="mention_dm" style={{ background: 'var(--surface-1)', color: 'var(--accent-text)' }}>👤 Mention &amp; DM Only</option>
                <option value="draft_only" style={{ background: 'var(--surface-1)', color: 'var(--warning)' }}>📝 Draft Approval Mode</option>
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 650 }}>Tone:</span>
              <select
                aria-label="AI Response Persona"
                value={
                  mode === 'project'
                    ? masterPersona
                    : activeChannel?.autoReplyPersona || 'professional'
                }
                onChange={(e) => onUpdatePersona(e.target.value as AutoReplyPersona)}
                style={{
                  background: 'var(--border)',
                  border: '1px solid var(--border-strong)',
                  borderRadius: 4,
                  color: 'var(--text-secondary)',
                  fontSize: 10,
                  fontWeight: 600,
                  padding: '2px 6px',
                  cursor: 'pointer',
                  outline: 'none'
                }}
              >
                <option value="professional" style={{ background: 'var(--surface-1)', color: 'var(--text)' }}>👔 Professional</option>
                <option value="friendly" style={{ background: 'var(--surface-1)', color: 'var(--success)' }}>😊 Friendly &amp; Warm</option>
                <option value="concise" style={{ background: 'var(--surface-1)', color: 'var(--info)' }}>⚡ Direct &amp; Concise</option>
                <option value="empathetic" style={{ background: 'var(--surface-1)', color: 'var(--accent-text)' }}>🤝 Empathetic ("Good Person")</option>
                <option value="technical" style={{ background: 'var(--surface-1)', color: 'var(--warning)' }}>🛠️ Technical &amp; Detailed</option>
                <option value="executive" style={{ background: 'var(--surface-1)', color: 'var(--accent-text)' }}>📊 Executive Summary</option>
              </select>
            </div>
          </div>
        </div>
      ) : null}

      <form
        className="chat-composer"
        onSubmit={(event) => {
          event.preventDefault()
          const directText = extractDirectSendText(draft)
          if (activeChannel && directText) {
            onSendDirectPlatformReply(directText)
          } else if (activeChannel && !isSlashCommandOrExplicitDispatch(draft)) {
            onSendDirectPlatformReply()
          } else {
            onSend()
          }
        }}
      >
        <div style={{ position: 'relative', width: '100%', flex: 1, display: 'flex' }}>
          <ComposerAutocompletePopover
            trigger={autocompleteTrigger}
            query={autocompleteQuery}
            sources={sources || (socialSource ? [socialSource] : [])}
            channels={allAvailableChannels}
            isScoped={mode === 'social' && Boolean(activeChannel)}
            powers={powers}
            onSelect={onSelectAutocomplete}
            onClose={() => setAutocompleteTrigger(null)}
          />
          <textarea
            ref={composerRef as React.RefObject<HTMLTextAreaElement>}
            value={draft}
            rows={1}
            aria-label="Ask about this project"
            placeholder={
              activeChanDisplay
                ? `Message ${activeChanDisplay.fullName} directly on ${platformName} (or type / for commands)…`
                : keyMissing
                  ? 'Add an AI key to start chatting'
                  : 'Ask about this project (type @ for accounts, # for channels, / for commands)…'
            }
            disabled={streaming || sendingReply || (!activeChannel && keyMissing)}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={onComposerKeyDown}
            onCompositionStart={() => {
              composingRef.current = true
            }}
            onCompositionEnd={() => {
              composingRef.current = false
            }}
          />
        </div>
        {streaming ? (
          <button
            type="button"
            className="chat-send is-stop"
            onClick={onStop}
            disabled={stopping}
          >
            {stopping ? 'Stopping…' : 'Stop'}
          </button>
        ) : (
          <button type="submit" className="chat-send" disabled={!canSend}>
            {sendingReply ? 'Sending…' : 'Send'}
          </button>
        )}
      </form>
      <p className="chat-visually-hidden" role="status" aria-live="polite">
        {liveMessage}
      </p>
    </>
  )
}
