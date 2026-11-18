import { describe, expect, it } from 'vitest'
import { INFO_FOOTNOTE, aboutPage, healthPage, tocOf } from '../../src/shared/cosmos-info'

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
    expect(tocOf('about').map((t) => t.id)).toEqual(aboutPage().sections.map((x) => x.id))
    expect(tocOf('health').map((t) => t.id)).toEqual(['vitals', 'forecast', 'endings', 'closing'])
  })
})
