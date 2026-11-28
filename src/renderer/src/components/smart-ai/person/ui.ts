import type React from 'react'

export const muted = 'var(--text-muted)'
export const card: React.CSSProperties = { padding: '20px 24px', borderRadius: 16, border: '1px solid var(--border)', background: 'var(--surface-1)', display: 'grid', gap: 14, minWidth: 0 }
export const label: React.CSSProperties = { fontSize: 11, letterSpacing: '.12em', textTransform: 'uppercase', color: muted }
export const input: React.CSSProperties = { padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-strong)', background: 'var(--field)', color: 'var(--text)', fontSize: 14, width: '100%', boxSizing: 'border-box', fontFamily: 'inherit' }
export const primary: React.CSSProperties = { padding: '10px 18px', borderRadius: 8, border: 0, background: 'var(--accent)', color: 'var(--accent-label)', fontWeight: 600, cursor: 'pointer', fontSize: 14 }
export const ghost: React.CSSProperties = { padding: '6px 10px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12 }
export const day = (iso: string): string => new Date(iso).toLocaleDateString('en-CA')
