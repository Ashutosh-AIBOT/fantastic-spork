import { describe, expect, it } from 'vitest'
import { INFO_FOOTNOTE, aboutPage, hasInfo, healthPage, labelsOf, tocOf } from '../../src/shared/cosmos-info'

describe('Universe pages text', () => {
  it('About explains the universe, the Big Bang and the expansion, with real numbers', () => {
    const text = JSON.stringify(aboutPage())
    for (const word of ['Big Bang', '13.8 billion', 'expand', 'dark energy', 'cosmic microwave background', 'observable universe']) expect(text, word).toContain(word)
    expect(aboutPage().sections.map((s) => s.id)).toEqual(['what', 'bigbang', 'expanding', 'galaxies', 'address'])
  })
  it('lists at least ten named galaxies, starting with ours, each with a note', () => {
    const rows = aboutPage().sections.find((s) => s.id === 'galaxies')!.table!
    expect(rows.length).toBeGreaterThanOrEqual(10)
    expect(rows[0]!.name).toMatch(/Milky Way/)
    for (const n of ['Andromeda', 'Triangulum', 'Whirlpool', 'Pinwheel', 'Sombrero', 'Magellanic']) expect(rows.some((r) => r.name.includes(n)), n).toBe(true)
    for (const r of rows) expect(r.note.length, r.name).toBeGreaterThan(20)
  })
  it('Health has vital signs, a diagnosis, a forecast ending at 10^100 years and the possible endings', () => {
    const h = healthPage()
    expect(h.vitals.length).toBeGreaterThanOrEqual(5)
    expect(h.diagnosis.length).toBeGreaterThan(20)
    expect(h.forecast.at(-1)!.when).toContain('10^100')
    expect(h.endings.map((e) => e.name)).toEqual(['Heat death (Big Freeze)', 'Big Rip', 'Big Crunch', 'Vacuum decay'])
  })
  it('ends with the calm word: humans first, a thousand years of care, a 500 year target', () => {
    const closing = healthPage().closing.join(' ')
    expect(closing).toMatch(/selfish/)
    expect(closing).toMatch(/thousand years/)
    expect(closing).toMatch(/500 years/)
  })
  it('says the figures are rounded estimates', () => { expect(INFO_FOOTNOTE).toMatch(/estimates/) })
  it('has key numbers, a composition that adds up to 100%, a status and a likelihood for every ending', () => {
    expect(aboutPage().highlights).toHaveLength(4)
    const comp = aboutPage().sections.find((x) => x.id === 'expanding')!.composition!
    expect(comp.reduce((n, c) => n + c.percent, 0)).toBe(100)
    expect(healthPage().status.label).toBe('Stable')
    for (const e of healthPage().endings) expect(e.likelihood, e.name).toBeTruthy()
  })
  it('every section list entry points at a section that exists', () => {
    expect(tocOf('universe', 'about').map((t) => t.id)).toEqual(aboutPage().sections.map((x) => x.id))
    expect(tocOf('universe', 'health').map((t) => t.id)).toEqual(['vitals', 'forecast', 'endings', 'closing'])
    expect(tocOf('milky-way', 'about').map((t) => t.id)).toEqual(aboutPage('milky-way').sections.map((x) => x.id))
    expect(tocOf('milky-way', 'health').map((t) => t.id)).toEqual(['vitals', 'forecast', 'endings', 'closing'])
  })
  it('has pages for the universe and the Milky Way, with the button labels the dropdowns use', () => {
    expect(hasInfo('universe')).toBe(true)
    expect(hasInfo('milky-way')).toBe(true)
    expect(hasInfo('andromeda')).toBe(false)
    expect(labelsOf('universe', 'about').menu).toBe('Cosmos · Universe · About')
    expect(labelsOf('universe', 'health').menu).toBe('Universe Health')
    expect(labelsOf('milky-way', 'about').menu).toBe('Milky Way · About')
    expect(labelsOf('milky-way', 'health').menu).toBe('Milky Way Health')
  })
  it('the Milky Way pages: its structure and all six arms, its health, a forecast with the Andromeda merger and the calm closing word', () => {
    const about = JSON.stringify(aboutPage('milky-way'))
    for (const w of ['barred spiral', 'Sagittarius A*', 'Orion Spur', 'Perseus Arm', 'Scutum–Centaurus Arm', 'Norma Arm', 'Outer Arm', 'Sagittarius Arm', '26,000', 'Local Group']) expect(about, w).toContain(w)
    expect(aboutPage('milky-way').sections.find((x) => x.id === 'arms')!.table).toHaveLength(6)
    const h = healthPage('milky-way')
    expect(h.vitals.length).toBeGreaterThanOrEqual(5)
    expect(JSON.stringify(h.forecast)).toContain('Andromeda')
    for (const e of h.endings) expect(e.likelihood, e.name).toBeTruthy()
    expect(h.closing.join(' ')).toMatch(/500 years/)
  })
  it('has pages for every step of the path with the labels the dropdowns use', () => {
    for (const [scope, about, health] of [['orion-spur', 'Orion Spur · About', 'Orion Spur Health'], ['solar-system', 'Solar System · About', 'Solar System Health'], ['earth', 'Earth · About', 'Earth Health']] as const) {
      expect(hasInfo(scope), scope).toBe(true)
      expect(labelsOf(scope, 'about').menu).toBe(about)
      expect(labelsOf(scope, 'health').menu).toBe(health)
      expect(aboutPage(scope).highlights).toHaveLength(4)
      expect(aboutPage(scope).sections.length).toBeGreaterThanOrEqual(3)
      expect(healthPage(scope).vitals.length).toBeGreaterThanOrEqual(4)
      expect(healthPage(scope).forecast.length).toBeGreaterThanOrEqual(3)
      for (const e of healthPage(scope).endings) expect(e.likelihood, e.name).toBeTruthy()
      expect(tocOf(scope, 'health').map((t) => t.id)).toEqual(['vitals', 'forecast', 'endings', 'closing'])
    }
  })
  it('Earth: what it is, why life is possible here, and its vital signs; the closing word keeps the 500 year target', () => {
    const about = JSON.stringify(aboutPage('earth'))
    for (const w of ['4.54 billion', 'Moon', 'nitrogen', 'magnetic field', 'liquid', 'Homo sapiens']) expect(about, w).toContain(w)
    const labels = healthPage('earth').vitals.map((v) => v.label)
    for (const w of ['Temperature', 'Carbon dioxide in the air', 'Sea level', 'Forests', 'Wildlife', 'Ozone layer']) expect(labels, w).toContain(w)
    const closing = healthPage('earth').closing.join(' ')
    expect(closing).toMatch(/selfish/); expect(closing).toMatch(/thousand years/); expect(closing).toMatch(/500 years/)
  })
  it('the Solar System and Orion Spur pages cover the planets, the Sun\'s future and the neighbourhood', () => {
    const solar = JSON.stringify(aboutPage('solar-system'))
    for (const w of ['Mercury', 'Neptune', 'asteroid belt', 'Kuiper belt', 'Oort cloud', 'Voyager 1']) expect(solar, w).toContain(w)
    expect(JSON.stringify(healthPage('solar-system').forecast)).toContain('red giant')
    const spur = JSON.stringify(aboutPage('orion-spur'))
    for (const w of ['Perseus Arm', 'Sagittarius Arm', 'Orion Nebula', 'Local Bubble', 'Alpha Centauri', 'Epsilon Eridani']) expect(spur, w).toContain(w)
  })
  it('every page has a three-line summary, its sources and a plain-words verdict', () => {
    for (const scope of ['universe', 'milky-way', 'orion-spur', 'solar-system', 'earth']) {
      expect(aboutPage(scope).summary, scope).toHaveLength(3)
      expect(aboutPage(scope).sources.length, scope).toBeGreaterThan(5)
      expect(healthPage(scope).plain.length, scope).toBeGreaterThan(30)
    }
  })
})
