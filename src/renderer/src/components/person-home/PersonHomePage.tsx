import React, { useState } from 'react'
import { PAGES, pageOf } from '../../../../shared/person-pages'
import { CheckIn } from './CheckIn'
import { Dashboard } from './Dashboard'
import { Fields } from './Fields'
import { More } from './More'
import { Targets } from './Targets'
import { TriesLog } from './TriesLog'
import { muted } from './ui'
import { usePerson } from './use-person-data'

/** The Home screen of a person of Voids Plans: a sidebar (Dashboard first, then life, every way to earn, money, and the journey: targets, tries and failures, daily check-in) and the chosen page. The same for everyone; what is written differs. */
export function PersonHomePage({ id, name }: { id: string; name: string }): React.JSX.Element {
  const [page, setPage] = useState('dashboard')
  const p = usePerson(id)
  const def = pageOf(page) ?? PAGES[0]!
  const groups = [...new Set(PAGES.map((x) => x.group))]
  return (
    <div data-testid="person-home" style={{ width: '100%', height: '100%', display: 'grid', gridTemplateColumns: 'minmax(210px, 250px) minmax(0, 1fr)', color: '#e8eaed', background: 'radial-gradient(ellipse at 50% -10%, #24165a 0%, #14122b 36%, #0d0d17 75%)' }}>
      <nav aria-label="Home pages" data-testid="person-nav" style={{ overflowY: 'auto', padding: '22px 14px', borderRight: '1px solid rgba(167,139,250,.14)', background: 'rgba(8,8,16,.55)', display: 'grid', alignContent: 'start', gap: 14 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '0 6px 8px' }}>
          <span aria-hidden style={{ width: 44, height: 44, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 20, fontWeight: 800, background: 'linear-gradient(135deg, #7c3aed, #4f46e5)' }}>{name.trim().charAt(0).toUpperCase()}</span>
          <div style={{ minWidth: 0 }}><b data-testid="person-name" style={{ fontSize: 16 }}>{name}</b><div style={{ fontSize: 11, color: muted, letterSpacing: '.14em', textTransform: 'uppercase' }}>Voids Plans</div></div>
        </div>
        {groups.map((g) => (
          <div key={g} style={{ display: 'grid', gap: 2 }}>
            <small style={{ color: muted, letterSpacing: '.16em', textTransform: 'uppercase', padding: '0 8px 4px' }}>{g}</small>
            {PAGES.filter((x) => x.group === g).map((x) => <button key={x.id} type="button" data-testid={`nav-${x.id}`} aria-current={x.id === page ? 'page' : undefined} onClick={() => setPage(x.id)} style={{ textAlign: 'left', display: 'flex', gap: 10, alignItems: 'center', padding: '8px 10px', borderRadius: 10, border: 0, cursor: 'pointer', fontSize: 14, color: x.id === page ? '#fff' : '#c9ccd6', background: x.id === page ? 'linear-gradient(135deg, rgba(124,58,237,.55), rgba(79,70,229,.45))' : 'transparent' }}><span aria-hidden>{x.icon}</span>{x.title}</button>)}
          </div>
        ))}
      </nav>
      <main data-testid="person-main" style={{ overflowY: 'auto', padding: '30px 28px 60px', minWidth: 0 }}>
        <div style={{ width: 'min(1000px, 100%)', margin: '0 auto', display: 'grid', gap: 18 }}>
          <header><h1 data-testid="page-title" style={{ margin: 0, fontSize: 'clamp(26px, 3.4vw, 38px)', fontWeight: 800 }}>{def.icon} {def.title}</h1><p style={{ margin: '4px 0 0', color: muted }}>{def.blurb}</p></header>
          {def.type === 'dashboard' ? <Dashboard values={p.values} entries={p.entries} go={setPage} />
            : def.type === 'more' ? <More personId={id} values={p.values} />
            : def.type === 'targets' ? <Targets personId={id} entries={p.entries} values={p.values} />
            : def.type === 'tries' ? <TriesLog personId={id} entries={p.entries} />
            : def.type === 'checkin' ? <CheckIn personId={id} entries={p.entries} />
            : <><Fields personId={id} page={def} values={p.values} />{def.type === 'way' ? <TriesLog personId={id} entries={p.entries} way={def.id} /> : null}</>}
        </div>
      </main>
    </div>
  )
}
