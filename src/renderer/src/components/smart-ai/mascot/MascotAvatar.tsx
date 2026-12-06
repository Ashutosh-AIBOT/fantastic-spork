import React from 'react'
import type { MascotExpression, MascotPack } from './mascot-packs'
import { MASCOT_PURPLE_IMAGES } from './mascot-images'

interface FaceSpec { eyes: React.JSX.Element; mouth: React.JSX.Element; badge?: string }

const EYE_NORMAL = <g><ellipse cx="-13" cy="-2" rx="5" ry="6.5" fill="white" /><ellipse cx="13" cy="-2" rx="5" ry="6.5" fill="white" /></g>
const EYE_WIDE = <g><ellipse cx="-13" cy="-2" rx="6.5" ry="8" fill="white" /><ellipse cx="13" cy="-2" rx="6.5" ry="8" fill="white" /></g>
const EYE_HAPPY = <g fill="none" stroke="white" strokeWidth="3" strokeLinecap="round"><path d="M-18-2 Q-13-9-8-2" /><path d="M8-2 Q13-9 18-2" /></g>
const EYE_SLEEPY = <g fill="none" stroke="white" strokeWidth="3" strokeLinecap="round"><path d="M-18-2 Q-13 2-8-2" /><path d="M8-2 Q13 2 18-2" /></g>
const EYE_SAD = <g><ellipse cx="-13" cy="0" rx="5" ry="6.5" fill="white" /><ellipse cx="13" cy="0" rx="5" ry="6.5" fill="white" /><path d="M-18-8 Q-13-11-8-8" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" /><path d="M8-8 Q13-11 18-8" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" /></g>
const EYE_THINK = <g><ellipse cx="-13" cy="-1" rx="5" ry="6" fill="white" /><ellipse cx="13" cy="-4" rx="5" ry="6" fill="white" /><path d="M5-13 Q13-17 21-13" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" /></g>

const MOUTH_SMILE = <path d="M-9 10 Q0 17 9 10" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
const MOUTH_BIG = <path d="M-11 9 Q0 22 11 9 Q0 16 -11 9" fill="white" />
const MOUTH_NEUTRAL = <path d="M-7 11 Q0 13 7 11" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
const MOUTH_O = <ellipse cx="0" cy="11" rx="5.5" ry="7" fill="white" />
const MOUTH_DOWN = <path d="M-8 14 Q0 8 8 14" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" />

const PACK_COLORS: Record<MascotPack, [string, string]> = {
  purple: ['var(--mascot-purple-1)', 'var(--mascot-purple-2)'],
  blue: ['var(--mascot-blue-1)', 'var(--mascot-blue-2)'],
  teal: ['var(--mascot-teal-1)', 'var(--mascot-teal-2)'],
  pink: ['var(--mascot-pink-1)', 'var(--mascot-pink-2)'],
  orange: ['var(--mascot-orange-1)', 'var(--mascot-orange-2)'],
  green: ['var(--mascot-green-1)', 'var(--mascot-green-2)']
}

const FACES: Record<MascotExpression, FaceSpec> = {
  idle: { eyes: EYE_NORMAL, mouth: MOUTH_SMILE },
  happy: { eyes: EYE_HAPPY, mouth: MOUTH_BIG },
  thinking: { eyes: EYE_THINK, mouth: MOUTH_NEUTRAL, badge: '…' },
  excited: { eyes: EYE_WIDE, mouth: MOUTH_BIG, badge: '✨' },
  sad: { eyes: EYE_SAD, mouth: MOUTH_DOWN },
  surprised: { eyes: EYE_WIDE, mouth: MOUTH_O, badge: '!' },
  sleepy: { eyes: EYE_SLEEPY, mouth: MOUTH_NEUTRAL, badge: 'zzz' },
  error: { eyes: EYE_SAD, mouth: MOUTH_DOWN, badge: '!' },
  searching: { eyes: EYE_NORMAL, mouth: MOUTH_NEUTRAL, badge: '🔍' },
  offline: { eyes: EYE_SLEEPY, mouth: MOUTH_NEUTRAL }
}

/**
 * A small cosmic-blob mascot: a glowing ringed orb whose face changes with what it is doing.
 * The "purple" pack uses real generated Moscot artwork (see /moscot-assets at the repo root);
 * every other colour pack falls back to a pure-SVG face until it gets its own generated set.
 */
export function MascotAvatar({
  pack = 'purple',
  expression = 'idle',
  size = 48,
  spin = false
}: {
  pack?: MascotPack
  expression?: MascotExpression
  size?: number
  spin?: boolean
}): React.JSX.Element {
  if (pack === 'purple') {
    return (
      <img
        src={MASCOT_PURPLE_IMAGES[expression]}
        alt={`Mascot, ${expression}`}
        width={size}
        height={size}
        data-testid="mascot-avatar"
        data-expression={expression}
        data-pack={pack}
        className={spin ? 'mascot-spin' : undefined}
        style={{ borderRadius: '50%' }}
      />
    )
  }
  const face = FACES[expression]
  const [c1, c2] = PACK_COLORS[pack]
  const gradId = `mascot-body-${pack}`
  return (
    <svg
      width={size}
      height={size}
      viewBox="-32 -32 64 64"
      role="img"
      aria-label={`Mascot, ${expression}`}
      data-testid="mascot-avatar"
      data-expression={expression}
      data-pack={pack}
    >
      <defs>
        <radialGradient id={gradId} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor={c1} />
          <stop offset="100%" stopColor={c2} />
        </radialGradient>
      </defs>
      <g className={spin ? 'mascot-spin' : undefined}>
        <ellipse cx="0" cy="2" rx="29" ry="9" fill="none" stroke={c1} strokeWidth="2.5" opacity="0.55" transform="rotate(-18 0 2)" />
      </g>
      <circle cx="0" cy="0" r="22" fill={`url(#${gradId})`} />
      {face.eyes}
      {face.mouth}
      {face.badge ? (
        <text x="16" y="-18" fontSize="12" textAnchor="middle">{face.badge}</text>
      ) : null}
    </svg>
  )
}
