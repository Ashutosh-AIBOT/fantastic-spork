import React from 'react'
import { XOMNI_IMAGE } from './xomni-image'

/**
 * The face of Xomni, the agent of every project card: the cute galaxy-hooded girl with the cat-ear headset. Used wherever the agent is Xomni
 * (project card chat, its sidebar row and its buttons); Slack, Teams and other agents keep their own icons.
 */
export function XomniLogo({ size = 24, title = 'Xomni' }: { size?: number; title?: string }): React.JSX.Element {
  return <img src={XOMNI_IMAGE} width={size} height={size} alt={title} data-testid="xomni-logo" draggable={false} style={{ flexShrink: 0, display: 'inline-block', verticalAlign: 'middle', borderRadius: Math.max(4, Math.round(size * 0.24)), objectFit: 'cover', boxShadow: size >= 28 ? '0 2px 10px rgba(124, 58, 237, 0.45)' : undefined }} />
}
