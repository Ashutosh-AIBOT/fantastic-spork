import type React from 'react'

export const muted = '#8b8fa8'
export const card: React.CSSProperties = { padding: '20px 24px', borderRadius: 16, border: '1px solid rgba(167,139,250,.16)', background: 'linear-gradient(180deg, rgba(255,255,255,.045), rgba(255,255,255,.02))', display: 'grid', gap: 14, minWidth: 0 }
export const label: React.CSSProperties = { fontSize: 11, letterSpacing: '.12em', textTransform: 'uppercase', color: muted }
export const input: React.CSSProperties = { padding: '10px 12px', borderRadius: 10, border: '1px solid rgba(255,255,255,.16)', background: '#17181d', color: '#e8eaed', fontSize: 14, width: '100%', boxSizing: 'border-box', fontFamily: 'inherit' }
export const primary: React.CSSProperties = { padding: '10px 18px', borderRadius: 10, border: 0, background: 'linear-gradient(135deg, #7c3aed, #4f46e5)', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: 14 }
export const ghost: React.CSSProperties = { padding: '6px 10px', borderRadius: 8, border: '1px solid rgba(255,255,255,.16)', background: 'transparent', color: '#c9ccd6', cursor: 'pointer', fontSize: 12 }
export const day = (iso: string): string => new Date(iso).toLocaleDateString('en-CA')
