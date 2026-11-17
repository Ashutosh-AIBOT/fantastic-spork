// One permission checkbox cell of a channel row. The four columns differ only in colours and labels, passed as props.
export interface ChannelToggleProps {
  on: boolean
  onChange: () => void
  label: string
  bg: string
  border: string
  accent: string
  color: string
  title?: string
}

export function ChannelToggle({ on, onChange, label, bg, border, accent, color, title }: ChannelToggleProps): React.JSX.Element {
  return (
    <div style={{ display: 'flex', justifyContent: 'center' }}>
      <label
        title={title}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          cursor: 'pointer',
          padding: '4px 10px',
          borderRadius: 6,
          background: on ? bg : 'rgba(255, 255, 255, 0.03)',
          border: on ? `1px solid ${border}` : '1px solid rgba(255, 255, 255, 0.08)',
          transition: 'all 0.12s ease'
        }}
      >
        <input type="checkbox" checked={on} onChange={onChange} style={{ cursor: 'pointer', accentColor: accent }} />
        <span style={{ fontSize: 11, fontWeight: 600, color: on ? color : '#64748b' }}>{on ? label : 'Off'}</span>
      </label>
    </div>
  )
}
