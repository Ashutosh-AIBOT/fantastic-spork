import React from 'react'
import { homeOf } from '../../../../shared/persons'
import { PersonSection } from './PersonSection'

const STATUS = { 'not-started': 'Not started', 'on-track': 'On track', behind: 'Behind', done: 'Done' } as const

/** The Home screen of a person of Voids Plans: the name and the goal on top, the five stages, a table of contents and the 13 sections. Values nobody has given say "Not provided yet". */
export function PersonHomePage({ id, name }: { id: string; name: string }): React.JSX.Element {
  const h = homeOf(id, name)
  const initial = name.trim().charAt(0).toUpperCase()
  return (
    <div data-testid="person-home" style={{ width: '100%', height: '100%', overflowY: 'auto', color: '#e8eaed', background: 'radial-gradient(ellipse at 50% -10%, #24165a 0%, #14122b 36%, #0d0d17 75%)' }}>
      <div style={{ width: 'min(1180px, 100%)', margin: '0 auto', padding: '36px 24px 60px', display: 'grid', gap: 24, boxSizing: 'border-box' }}>
        <header style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 22, alignItems: 'center' }}>
          <span aria-hidden style={{ width: 84, height: 84, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 38, fontWeight: 800, background: 'linear-gradient(135deg, #7c3aed, #4f46e5)', boxShadow: '0 0 50px 6px rgba(124,58,237,.4)' }}>{initial}</span>
          <div style={{ minWidth: 0 }}>
            <small style={{ letterSpacing: '.3em', textTransform: 'uppercase', color: '#a78bfa' }}>Voids Plans · Home</small>
            <h1 data-testid="person-name" style={{ margin: '6px 0 0', fontSize: 'clamp(30px, 4.4vw, 50px)', fontWeight: 800, letterSpacing: '-.02em' }}>{h.name}</h1>
          </div>
        </header>
        <figure data-testid="person-goal" style={{ margin: 0, padding: '22px 28px', borderRadius: 18, border: '1px solid rgba(250,204,21,.3)', background: 'linear-gradient(180deg, rgba(250,204,21,.09), rgba(250,204,21,.02))' }}>
          <small style={{ letterSpacing: '.24em', textTransform: 'uppercase', color: '#b8a24a' }}>The goal</small>
          <div style={{ marginTop: 6, fontSize: 'clamp(20px, 2.8vw, 30px)', fontWeight: 700, color: '#fdf3c4' }}>{h.goal}</div>
          <ol data-testid="person-stages" style={{ listStyle: 'none', margin: '18px 0 0', padding: 0, display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
            {h.stages.map((s) => <li key={s.label} style={{ padding: '10px 14px', borderRadius: 12, background: 'rgba(0,0,0,.28)', fontSize: 13 }}><b>{s.label}</b><div style={{ color: '#9aa0b8', marginTop: 2 }}>{s.target === null ? 'Target not set yet' : `${s.target}${s.unit ? ` ${s.unit}` : ''}${s.due ? ` by ${s.due}` : ''}`}</div><div style={{ color: '#a78bfa', marginTop: 2 }}>{STATUS[s.status]}</div></li>)}
          </ol>
        </figure>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 200px) minmax(0, 1fr)', gap: 24, alignItems: 'start' }}>
          <nav aria-label="On this page" data-testid="person-toc" style={{ position: 'sticky', top: 12, display: 'grid', gap: 2, fontSize: 13 }}>
            <small style={{ color: '#8b8fa8', letterSpacing: '.14em', textTransform: 'uppercase', marginBottom: 6 }}>On this page</small>
            {h.sections.map((s, i) => <button key={s.id} type="button" onClick={() => document.getElementById(`person-${s.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} style={{ textAlign: 'left', background: 'none', border: 0, color: '#c9ccd6', padding: '5px 8px', borderRadius: 8, cursor: 'pointer' }}>{String(i).padStart(2, '0')} · {s.title}</button>)}
          </nav>
          <div style={{ display: 'grid', gap: 18, minWidth: 0 }}>{h.sections.map((s, i) => <PersonSection key={s.id} s={s} n={i} />)}</div>
        </div>
      </div>
    </div>
  )
}
