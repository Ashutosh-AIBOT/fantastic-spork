import React from 'react'
import { VOID_ICON, VOID_IMAGE } from './void-image'

/** The round picture of the Void, for any place that needs its logo. Still: it never moves or reacts. */
export function VoidMark({ size = 24, big = false, title = 'The Void' }: { size?: number; big?: boolean; title?: string }): React.JSX.Element {
  return <img src={big ? VOID_IMAGE : VOID_ICON} width={size} height={size} alt={title} data-testid="void-mark" draggable={false} style={{ flexShrink: 0, display: 'inline-block', verticalAlign: 'middle', borderRadius: '50%', objectFit: 'cover', boxShadow: size >= 64 ? '0 0 80px 12px rgba(139,92,246,.55)' : undefined }} />
}
