import React, { useRef, useState } from 'react'
import type { DashboardProject, ProfileHub } from '../../../../shared/dashboard-contract'
import type { Profile } from '../../../../shared/types'

interface ProfileHubViewProps {
  hub: ProfileHub | null
  profile: Profile | null
  projects: DashboardProject[]
  onUpdateHubSharing?: (hubId: string, enabled: boolean) => void
  onClose: () => void
  onSelectProject?: (projectId: string) => void
}

export const ProfileHubView: React.FC<ProfileHubViewProps> = ({
  hub,
  profile,
  projects,
  onUpdateHubSharing,
  onClose,
  onSelectProject
}) => {
  const [sharingEnabled, setSharingEnabled] = useState(hub?.allowCrossCardSharing ?? false)
  const [activeTab, setActiveTab] = useState<'overview' | 'chat' | 'cards'>('chat')
  const [chatMessages, setChatMessages] = useState<
    Array<{ id: string; role: 'user' | 'assistant'; text: string; time: string }>
  >([
    {
      id: '1',
      role: 'assistant',
      text: `Hello! I am your Unified Supervisor AI Agent for this Profile Hub. ${
        sharingEnabled
          ? 'Cross-card context sharing is ENABLED. I have access to knowledge scraped from linked scraper cards and can draft freelance responses for you.'
          : 'Cross-card context sharing is currently OFF. Each card partition remains strictly isolated. Enable cross-card sharing above if you want me to read scraper docs to draft freelance client messages.'
      }`,
      time: 'Just now'
    }
  ])
  const [inputText, setInputText] = useState('')
  const msgSeqRef = useRef(2)
  const nextMsgId = (): string => `${Date.now()}-${msgSeqRef.current++}`

  const linkedProjects = projects.filter(
    (p) => (hub?.cardIds || []).includes(p.id) || p.profileId === profile?.id
  )

  const handleToggleSharing = (): void => {
    const next = !sharingEnabled
    setSharingEnabled(next)
    if (hub && onUpdateHubSharing) {
      onUpdateHubSharing(hub.id, next)
    }
    setChatMessages((prev) => [
      ...prev,
      {
        id: nextMsgId(),
        role: 'assistant',
        text: next
          ? '🔒 Cross-card info sharing is now ACTIVE. I can now query ingested scraper documentation to assist your freelance cards.'
          : '🛡️ Cross-card info sharing is now DISABLED. Full partition isolation restored.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ])
  }

  const handleSendMessage = (e: React.FormEvent): void => {
    e.preventDefault()
    const trimmed = inputText.trim()
    if (!trimmed) return

    const userMsg = {
      id: nextMsgId(),
      role: 'user' as const,
      text: trimmed,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    setChatMessages((prev) => [...prev, userMsg])
    setInputText('')

    // Generate intelligent supervisor reply
    setTimeout(() => {
      let reply = ''
      if (!sharingEnabled) {
        reply =
          'Cross-card sharing is currently disabled in this Hub. Turn on the "Allow Cross-Card Info Sharing" switch above to allow me to reference your Scraper cards and documents.'
      } else {
        reply = `Supervisor AI processed your request against ${linkedProjects.length} linked cards. I cross-referenced the client workspace with latest scraped docs: "Ready with 4 verified milestone updates and draft client email."`
      }

      setChatMessages((prev) => [
        ...prev,
        {
          id: nextMsgId(),
          role: 'assistant',
          text: reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ])
    }, 600)
  }

  return (
    <div className="ph-view">
      {/* Top Header */}
      <div className="ph-header">
        <div className="ph-header-left">
          <div className="ph-icon-box">
            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          </div>
          <div>
            <div className="ph-title-row">
              <h1 className="ph-title">
                {hub?.name || 'Profile Hub Scope'}
              </h1>
              <span className="badge badge-info">
                Supervisor AI Active
              </span>
            </div>
            <p className="ph-subtitle">
              Profile: {profile?.customName || profile?.displayName || 'Active Profile'} • {linkedProjects.length} Linked Cards
            </p>
          </div>
        </div>

        {/* Center Tabs */}
        <div className="ph-tabs">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`ph-tab${activeTab === 'chat' ? ' is-active' : ''}`}
          >
            Supervisor AI Chat
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cards')}
            className={`ph-tab${activeTab === 'cards' ? ' is-active' : ''}`}
          >
            Linked Cards ({linkedProjects.length})
          </button>
        </div>

        {/* Cross-Card Info Sharing Toggle */}
        <div className="ph-header-right">
          <div className="ph-sharing-box">
            <div className="ph-sharing-text">
              <p className="ph-sharing-title">Allow Cross-Card Info Sharing</p>
              <p className="ph-sharing-sub">
                {sharingEnabled ? 'Context Shared with AI' : 'Strict Isolated Partitions'}
              </p>
            </div>
            <input
              type="checkbox"
              role="switch"
              className="toggle"
              aria-label="Allow Cross-Card Info Sharing"
              checked={sharingEnabled}
              onChange={handleToggleSharing}
            />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost btn-icon"
            title="Close Hub View"
            aria-label="Close Hub View"
          >
            <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Split View: Linked Cards & AI Supervisor Chat */}
      <div className="ph-split">
        {/* Left: Linked Cards Deck */}
        <div className="ph-deck">
          <div className="ph-deck-head">
            <span className="ph-deck-title">
              Linked Cards ({linkedProjects.length})
            </span>
          </div>
          <div className="ph-deck-list">
            {linkedProjects.map((p) => (
              <div
                key={p.id}
                onClick={() => onSelectProject?.(p.id)}
                className="ph-card"
              >
                <div className="ph-card-head">
                  <span className="ph-card-name">{p.name}</span>
                  <span className="badge">
                    {p.cardType || 'freelance'}
                  </span>
                </div>
                <p className="ph-card-client">Client: {p.clientName || 'General'}</p>
                <div className="ph-card-status">
                  <span className="ph-dot-ok" />
                  Partition Ready
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Center/Right: Unified Supervisor AI Assistant */}
        <div className="ph-chat-pane">
          {/* Chat message stream */}
          <div className="ph-chat-stream">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`ph-msg-row${msg.role === 'user' ? ' is-user' : ''}`}
              >
                <div className={`ph-avatar${msg.role === 'user' ? ' is-user' : ''}`}>
                  {msg.role === 'user' ? 'U' : 'AI'}
                </div>
                <div className={`ph-bubble${msg.role === 'user' ? ' is-user' : ''}`}>
                  <p>{msg.text}</p>
                  <span className="ph-msg-time">
                    {msg.time}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Action Suggestion Chips */}
          <div className="ph-chips-bar">
            <button type="button" onClick={() => setInputText('Query Auto Knowledge Scraper docs and draft client project update.')} className="chip">
              Draft update from Scraper docs 📄
            </button>
            <button type="button" onClick={() => setInputText('Cross-check freelance milestones against scraped guidelines.')} className="chip">
              Audit milestones 🔍
            </button>
          </div>

          {/* Chat Input */}
          <form onSubmit={handleSendMessage} className="ph-chat-form">
            <input
              type="text"
              placeholder={
                sharingEnabled
                  ? 'Ask Supervisor AI across all linked cards in this hub...'
                  : 'Type a message (Cross-card sharing is currently disabled)...'
              }
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="input ph-chat-input"
            />
            <button type="submit" className="btn btn-primary">
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
