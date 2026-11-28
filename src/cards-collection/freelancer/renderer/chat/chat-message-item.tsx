import { XomniLogo } from '../../../../renderer/src/components/XomniLogo'
import React from 'react'
import type {
  DashboardProjectChatSourceRef,
  ProjectSource
} from '../../../../shared/dashboard-contract'
import type { A2ATaskEvent, A2AResultEvent } from '../../../../renderer/src/lib/a2a-bus'
import { A2ADispatchCard, A2AReceivedTaskCard, A2AResultCard } from '../agent-task-card'
import ChatMarkdown from '../ChatMarkdown'
import { ActionCard } from './chat-action-cards'
import { parseActionCard, sourceLabel, timeLabel } from './chat-helpers'
export interface DisplayChatMessage {
  id: string
  role: 'user' | 'assistant' | 'client'
  authorName: string
  atIso: string
  content: string
  isAutoReply?: boolean
  isMine?: boolean
  pending?: boolean
  failed?: boolean
  sources?: DashboardProjectChatSourceRef[]
  stopped?: boolean
  a2aTask?: A2ATaskEvent
  a2aReceived?: A2ATaskEvent
  a2aResult?: A2AResultEvent
}

export interface ChatMessageItemProps {
  message: DisplayChatMessage
  index: number
  platformName: string
  copiedKey: string | null
  onCopy: (key: string, text: string) => void
  onOpenSource?: (source: DashboardProjectChatSourceRef) => void
  onOpenControl?: () => void
  sources?: ProjectSource[]
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = ({
  message,
  index,
  platformName,
  copiedKey,
  onCopy,
  onOpenSource,
  onOpenControl,
  sources
}) => {
  const key = message.id || `${index}-${message.atIso}`
  const isClient = message.role === 'client'
  const isAuto = Boolean(message.isAutoReply)
  const isUser = message.role === 'user'
  const initialLetter = isClient
    ? (message.authorName.replace(/^[#@]+/, '').charAt(0) || 'C').toUpperCase()
    : ''

  return (
    <div
      className={`chat-msg is-${message.role}${isAuto ? ' is-auto-reply' : ''}${message.stopped ? ' is-stopped' : ''}`}
      key={key}
    >
      <div className="chat-msg-meta">
        {isClient ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="chat-msg-avatar client-avatar">
              {initialLetter}
            </span>
            <span style={{ color: 'var(--accent-text)', fontWeight: 650 }}>
              {message.authorName}
            </span>
          </div>
        ) : isAuto ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="chat-msg-avatar ai-avatar">
              ⚡
            </span>
            <span style={{ color: 'var(--success)', fontWeight: 700 }}>
              Cosmic AI
            </span>
            <span
              style={{
                fontSize: 9,
                background: 'color-mix(in srgb, var(--success) 20%, transparent)',
                color: 'var(--success)',
                padding: '1px 6px',
                borderRadius: 3,
                fontWeight: 700
              }}
            >
              AUTO-REPLY (~150ms)
            </span>
          </div>
        ) : isUser ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="chat-msg-avatar user-avatar">
              Y
            </span>
            <span style={{ color: 'var(--accent-text)', fontWeight: 650 }}>
              You
            </span>
            <span
              style={{
                fontSize: 9,
                background: 'var(--accent-soft)',
                color: 'var(--accent-text)',
                padding: '1px 6px',
                borderRadius: 3,
                fontWeight: 700
              }}
            >
              {platformName === 'WhatsApp' || platformName === 'Teams' ? 'DIRECT WEB' : 'DIRECT API'}
            </span>
          </div>
        ) : (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>{message.role === 'assistant' && /^(cosmic|xomni)( supervisor)?$/i.test(message.authorName.trim()) ? <><XomniLogo size={20} /><b style={{ color: 'var(--accent-text)' }}>Xomni</b></> : message.authorName}</span>
        )}
        <span>{timeLabel(message.atIso)}</span>
        {message.pending ? <span style={{ color: 'var(--warning)', fontSize: 10 }}>sending…</span> : null}
        {message.failed ? <span style={{ color: 'var(--danger)', fontSize: 10 }}>failed</span> : null}
        {message.stopped ? <span>stopped</span> : null}
      </div>

      <div className="chat-bubble">
        {message.a2aTask ? <A2ADispatchCard task={message.a2aTask} /> : null}
        {message.a2aReceived ? <A2AReceivedTaskCard task={message.a2aReceived} /> : null}
        {message.a2aResult ? <A2AResultCard result={message.a2aResult} /> : null}

        {message.role === 'assistant' && !isAuto ? (
          (() => {
            const { cleanContent, card, rawAction } = parseActionCard(message.content)
            return (
              <>
                {rawAction ? (
                  <details
                    style={{
                      margin: '0 0 8px',
                      padding: '4px 8px',
                      borderRadius: 6,
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border)',
                      fontSize: 11,
                      color: 'var(--text-muted)'
                    }}
                  >
                    <summary
                      style={{
                        cursor: 'pointer',
                        fontWeight: 600,
                        color: 'var(--accent-text)',
                        outline: 'none',
                        userSelect: 'none'
                      }}
                    >
                      ⚡ Action: {rawAction.action || 'dispatched'} (expand details)
                    </summary>
                    <pre
                      style={{
                        margin: '6px 0 2px',
                        fontSize: 10,
                        overflowX: 'auto',
                        color: 'var(--text-secondary)'
                      }}
                    >
                      {JSON.stringify(rawAction, null, 2)}
                    </pre>
                  </details>
                ) : null}
                {cleanContent ? <ChatMarkdown text={cleanContent} /> : null}
                {card ? <ActionCard card={card} onOpenControl={onOpenControl} /> : null}
              </>
            )
          })()
        ) : (
          message.content ? message.content : null
        )}
      </div>

      {message.role === 'assistant' && !isAuto && message.content ? (
        <div className="chat-msg-actions">
          <button
            type="button"
            className="chat-copy"
            onClick={() => onCopy(key, message.content)}
          >
            {copiedKey === key ? 'Copied' : 'Copy'}
          </button>
          {message.sources && message.sources.length > 0 ? (
            <div className="chat-sources" aria-label="Sources">
              {message.sources.map((source) => {
                const srcPlatform =
                  sources?.find((s) => (s.channels ?? []).some((c: { id: string }) => c.id === source.channelId))
                    ?.platform ?? platformName
                return (
                  <button
                    type="button"
                    className="chat-source"
                    key={`${source.source}:${source.channelId}:${source.ts}`}
                    title={`${sourceLabel(source.source, srcPlatform)} · ${source.ts}`}
                    onClick={() => onOpenSource?.(source)}
                    disabled={!onOpenSource}
                  >
                    #{source.channelName}
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
