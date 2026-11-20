import React, { useId } from 'react'

/**
 * The face of Xomni, the agent of every project card: a cheerful girl with a headset, star-pinned buns and big sparkling eyes on the app's violet badge.
 * Used wherever the agent is Xomni (project card chat, its sidebar row and its buttons); Slack, Teams and other agents keep their own icons.
 */
export function XomniLogo({ size = 24, title = 'Xomni' }: { size?: number; title?: string }): React.JSX.Element {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const g = (n: string): string => `url(#${n}${id})`
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={title} data-testid="xomni-logo" style={{ flexShrink: 0, display: 'inline-block', verticalAlign: 'middle' }}>
      <defs>
        <linearGradient id={`bg${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6d5cf6" /><stop offset=".55" stopColor="#8b3df0" /><stop offset="1" stopColor="#c04bd8" /></linearGradient>
        <radialGradient id={`glow${id}`} cx=".5" cy=".42" r=".6"><stop offset="0" stopColor="#fff" stopOpacity=".38" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <linearGradient id={`hair${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a2a7a" /><stop offset="1" stopColor="#231757" /></linearGradient>
        <linearGradient id={`iris${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c3aed" /><stop offset=".6" stopColor="#38bdf8" /><stop offset="1" stopColor="#67e8f9" /></linearGradient>
        <linearGradient id={`skin${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff0e6" /><stop offset="1" stopColor="#ffd9c7" /></linearGradient>
        <path id={`star${id}`} d="M0-9 L2.6-2.9 L9-2.9 L3.9 1.3 L5.6 8 L0 4.2 L-5.6 8 L-3.9 1.3 L-9-2.9 L-2.6-2.9Z" />
      </defs>
      <rect width="200" height="200" rx="46" fill={g('bg')} />
      <circle cx="100" cy="96" r="92" fill={g('glow')} />
      <ellipse cx="100" cy="112" rx="66" ry="68" fill={g('hair')} />
      <circle cx="48" cy="56" r="21" fill={g('hair')} /><circle cx="152" cy="56" r="21" fill={g('hair')} />
      <use href={`#star${id}`} fill="#ffd34e" transform="translate(48 56) scale(.95)" /><use href={`#star${id}`} fill="#ffd34e" transform="translate(152 56) scale(.95)" />
      <path d="M34 200 C38 166 68 152 100 152 C132 152 162 166 166 200Z" fill="#fff6ff" />
      <path d="M70 156 C82 168 118 168 130 156 L126 152 C112 160 88 160 74 152Z" fill="#c9b6ff" />
      <circle cx="100" cy="166" r="9" fill="#22d3ee" /><circle cx="97" cy="163" r="3" fill="#fff" opacity=".9" />
      <ellipse cx="100" cy="116" rx="52" ry="47" fill={g('skin')} />
      <path d="M46 108 C44 66 72 46 100 46 C130 46 156 66 154 108 C146 88 132 80 118 84 C110 70 90 70 82 84 C68 80 54 88 46 108Z" fill={g('hair')} />
      <path d="M112 50 C122 54 134 62 140 74 C128 68 118 66 108 66Z" fill="#38d6f0" />
      <path d="M44 112 C40 62 70 38 100 38 C132 38 160 62 156 112" fill="none" stroke="#efeaff" strokeWidth="7" strokeLinecap="round" />
      <rect x="32" y="104" width="22" height="34" rx="11" fill="#22d3ee" /><rect x="146" y="104" width="22" height="34" rx="11" fill="#22d3ee" />
      <rect x="37" y="112" width="12" height="18" rx="6" fill="#0e7490" opacity=".55" /><rect x="151" y="112" width="12" height="18" rx="6" fill="#0e7490" opacity=".55" />
      <path d="M160 134 C164 152 150 162 132 162" fill="none" stroke="#efeaff" strokeWidth="4.5" strokeLinecap="round" /><circle cx="128" cy="162" r="6.5" fill="#ff8fb1" />
      <ellipse cx="76" cy="118" rx="13" ry="16" fill="#2a1a52" /><ellipse cx="124" cy="118" rx="13" ry="16" fill="#2a1a52" />
      <ellipse cx="76" cy="121" rx="10" ry="12.5" fill={g('iris')} /><ellipse cx="124" cy="121" rx="10" ry="12.5" fill={g('iris')} />
      <ellipse cx="76" cy="123" rx="5" ry="6" fill="#1b1040" /><ellipse cx="124" cy="123" rx="5" ry="6" fill="#1b1040" />
      <circle cx="71" cy="113" r="4.6" fill="#fff" /><circle cx="119" cy="113" r="4.6" fill="#fff" /><circle cx="80" cy="128" r="2.2" fill="#fff" /><circle cx="128" cy="128" r="2.2" fill="#fff" />
      <path d="M62 104 C68 98 80 98 88 104" fill="none" stroke="#2a1a52" strokeWidth="3" strokeLinecap="round" /><path d="M112 104 C120 98 132 98 138 104" fill="none" stroke="#2a1a52" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="60" cy="140" rx="9" ry="5.5" fill="#ff8fb1" opacity=".65" /><ellipse cx="140" cy="140" rx="9" ry="5.5" fill="#ff8fb1" opacity=".65" />
      <path d="M91 142 C95 149 105 149 109 142 C104 144 96 144 91 142Z" fill="#d14a6b" />
    </svg>
  )
}
