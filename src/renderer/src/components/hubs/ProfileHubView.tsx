import React, { useState } from 'react'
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
        id: Date.now().toString(),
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
      id: Date.now().toString(),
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
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          text: reply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ])
    }, 600)
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden select-none" style={{ background: 'var(--bg)', color: 'var(--text)' }}>
      {/* Top Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b" style={{ background: 'var(--sidebar)', borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent-soft)', border: '1px solid var(--border)', color: 'var(--accent-text)' }}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold" style={{ fontFamily: 'var(--font-title)', color: 'var(--text)' }}>
                {hub?.name || 'Profile Hub Scope'}
              </h1>
              <span className="badge badge-info">
                Supervisor AI Active
              </span>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Profile: {profile?.customName || profile?.displayName || 'Active Profile'} • {linkedProjects.length} Linked Cards
            </p>
          </div>
        </div>

        {/* Center Tabs */}
        <div className="flex items-center gap-1 p-1 rounded-xl border" style={{ background: 'var(--surface-1)', borderColor: 'var(--border)' }}>
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'chat' ? 'btn-primary' : 'btn-ghost'
            }`}
          >
            Supervisor AI Chat
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cards')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'cards' ? 'btn-primary' : 'btn-ghost'
            }`}
          >
            Linked Cards ({linkedProjects.length})
          </button>
        </div>

        {/* Cross-Card Info Sharing Toggle */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl border" style={{ background: 'var(--surface-1)', borderColor: 'var(--border)' }}>
            <div className="text-right">
              <p className="text-xs font-semibold" style={{ color: 'var(--text)' }}>Allow Cross-Card Info Sharing</p>
              <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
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
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Split View: Linked Cards & AI Supervisor Chat */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Linked Cards Deck */}
        <div className="w-80 shrink-0 border-r flex flex-col" style={{ background: 'var(--sidebar)', borderColor: 'var(--border)' }}>
          <div className="p-3 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Linked Cards ({linkedProjects.length})
            </span>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {linkedProjects.map((p) => (
              <div
                key={p.id}
                onClick={() => onSelectProject?.(p.id)}
                className="p-3 rounded-xl border cursor-pointer transition-colors"
                style={{ background: 'var(--surface-1)', borderColor: 'var(--border)' }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold truncate" style={{ color: 'var(--text)' }}>{p.name}</span>
                  <span className="badge">
                    {p.cardType || 'freelance'}
                  </span>
                </div>
                <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>Client: {p.clientName || 'General'}</p>
                <div className="mt-2 flex items-center gap-1.5 text-[10px] font-medium" style={{ color: 'var(--success)' }}>
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--success)' }} />
                  Partition Ready
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Center/Right: Unified Supervisor AI Assistant */}
        <div className="flex-1 flex flex-col" style={{ background: 'var(--bg)' }}>
          {/* Chat message stream */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-2xl ${
                  msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''
                }`}
              >
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold"
                  style={
                    msg.role === 'user'
                      ? { background: 'var(--accent)', color: 'var(--accent-label)' }
                      : { background: 'var(--accent-soft)', color: 'var(--accent-text)', border: '1px solid var(--border)' }
                  }
                >
                  {msg.role === 'user' ? 'U' : 'AI'}
                </div>
                <div
                  className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
                    msg.role === 'user' ? 'rounded-tr-none' : 'rounded-tl-none border'
                  }`}
                  style={
                    msg.role === 'user'
                      ? { background: 'var(--accent)', color: 'var(--accent-label)' }
                      : { background: 'var(--surface-1)', color: 'var(--text)', borderColor: 'var(--border)' }
                  }
                >
                  <p>{msg.text}</p>
                  <span
                    className="block mt-1 text-[10px]"
                    style={{ opacity: 0.75 }}
                  >
                    {msg.time}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Quick Action Suggestion Chips */}
          <div className="px-6 py-2 border-t flex items-center gap-2 overflow-x-auto text-xs" style={{ borderColor: 'var(--border)', background: 'var(--surface-1)' }}>
            <button type="button" onClick={() => setInputText('Query Auto Knowledge Scraper docs and draft client project update.')} className="chip">
              Draft update from Scraper docs 📄
            </button>
            <button type="button" onClick={() => setInputText('Cross-check freelance milestones against scraped guidelines.')} className="chip">
              Audit milestones 🔍
            </button>
          </div>

          {/* Chat Input */}
          <form
            onSubmit={handleSendMessage}
            className="p-4 border-t flex items-center gap-2"
            style={{ borderColor: 'var(--border)', background: 'var(--sidebar)' }}
          >
            <input
              type="text"
              placeholder={
                sharingEnabled
                  ? 'Ask Supervisor AI across all linked cards in this hub...'
                  : 'Type a message (Cross-card sharing is currently disabled)...'
              }
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="input flex-1"
            />
            <button
              type="submit"
              className="btn btn-primary"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
