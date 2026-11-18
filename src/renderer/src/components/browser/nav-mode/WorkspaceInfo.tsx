import React from 'react'

const GETS: ReadonlyArray<{ icon: string; name: string; text: string }> = [
  { icon: '🙂', name: 'Profiles', text: 'Global, Individual and a read-only Observer, kept inside this working space.' },
  { icon: '🗂️', name: 'Cards', text: 'Project cards, each with its own dashboard, Slack, Teams, WhatsApp, session and data.' },
  { icon: '🧭', name: 'Domains', text: 'Group your cards by field of knowledge and filter them in one click.' },
  { icon: '🔒', name: 'Isolation', text: 'Nothing leaks between working spaces: profiles, cards and logs stay apart.' }
]

/** What a working space is and what you get inside it. Shown beside the name field, and on the welcome page. */
export function WorkspaceInfo(): React.JSX.Element {
  return (
    <div data-testid="workspace-info">
      <h4 style={{ margin: '0 0 6px', fontSize: 15 }}>What is a working space?</h4>
      <p style={{ margin: '0 0 14px', fontSize: 13, lineHeight: 1.5, opacity: 0.8 }}>The home of one company, client group or project area. It keeps your profiles and cards together, and apart from everything else.</p>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.08em', opacity: 0.6, marginBottom: 8 }}>WHAT YOU GET INSIDE</div>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
        {GETS.map((g) => (
          <li key={g.name} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '9px 11px', borderRadius: 10, background: 'rgba(255,255,255,0.05)' }}>
            <span style={{ fontSize: 20 }} aria-hidden="true">{g.icon}</span>
            <span><b style={{ fontSize: 13 }}>{g.name}</b><small style={{ display: 'block', fontSize: 11.5, opacity: 0.75, marginTop: 2 }}>{g.text}</small></span>
          </li>
        ))}
      </ul>
    </div>
  )
}
