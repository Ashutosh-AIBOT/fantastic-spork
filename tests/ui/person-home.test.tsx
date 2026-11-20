// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PersonHomePage } from '../../src/renderer/src/components/person-home'
import { usePersonStore } from '../../src/renderer/src/components/person-home/use-person-data'
import { ASHUTOSH_ID, defaultsOf, seedEntriesOf, THIAGO_ID } from '../../src/shared/persons'

let data: { values: Record<string, string>; entries: Array<{ id: string; kind: string; at: string; way?: string; data: Record<string, unknown> }> }
const ok = () => ({ ok: true, value: JSON.parse(JSON.stringify(data)) })
const people = {
  data: vi.fn(async () => ok()),
  setValue: vi.fn(async (_id: string, k: string, v: string) => { if (v) data.values[k] = v; else delete data.values[k]; return ok() }),
  addEntry: vi.fn(async (_id: string, e: { kind: string; way?: string; data: Record<string, unknown> }) => { data.entries.push({ id: `e${data.entries.length}`, at: new Date().toISOString(), ...e }); return ok() }),
  updateEntry: vi.fn(async () => ok()), removeEntry: vi.fn(async () => ok())
}
beforeEach(() => { data = { values: {}, entries: [] }; usePersonStore.setState({ byId: {}, error: null }); (window as any).api = { people }; Object.values(people).forEach((f) => f.mockClear()) })
afterEach(cleanup)
const open = async (): Promise<void> => { render(<PersonHomePage id={ASHUTOSH_ID} name="Ashutosh" />); await act(async () => undefined) }

describe('Person Home page', () => {
  it('opens on the Dashboard with the goal, and the sidebar lists every page', async () => {
    await open()
    expect(screen.getByTestId('page-title').textContent).toContain('Dashboard'); expect(screen.getByTestId('dash-goal').textContent).toContain('Become the Top 1 human on Earth.')
    const nav = screen.getByTestId('person-nav'); expect(nav.querySelectorAll('button')).toHaveLength(16)
    expect(nav.textContent).toMatch(/Dashboard.*About me.*Home.*School.*College.*Company worker.*Content creation.*Social media.*Trader.*Freelancer.*Business.*More ways.*Money and risks.*Targets and wishes.*Tries and failures.*Daily check-in/)
  })
  it('Ashutosh has only what he said; the rest says Not provided yet, and a click writes an answer', async () => {
    await open(); fireEvent.click(screen.getByTestId('nav-about'))
    expect(screen.getByTestId('answer-about.name').textContent).toContain('Ashutosh'); expect(screen.getByTestId('answer-about.city').textContent).toContain('Not provided yet')
    fireEvent.click(screen.getByTestId('answer-about.city').querySelector('button')!)
    const box = screen.getByLabelText('City'); fireEvent.change(box, { target: { value: 'Pune' } }); await act(async () => { fireEvent.keyDown(box, { key: 'Enter' }) })
    expect(people.setValue).toHaveBeenCalledWith(ASHUTOSH_ID, 'about.city', 'Pune'); expect(screen.getByTestId('answer-about.city').textContent).toContain('Pune')
  })
  it('Content creation has 7 profile slots and its own tries log', async () => {
    await open(); fireEvent.click(screen.getByTestId('nav-content'))
    expect(screen.getByTestId('slots').textContent).toContain('Profile 7 of 7'); expect(screen.getByTestId('tries-log')).toBeTruthy()
  })
  it('a try added on a way is saved for that way and shows in the list', async () => {
    await open(); fireEvent.click(screen.getByTestId('nav-trader'))
    fireEvent.change(screen.getByLabelText('What I tried'), { target: { value: 'Swing trade' } }); fireEvent.change(screen.getByLabelText('What came of it'), { target: { value: 'Failed' } })
    await act(async () => { fireEvent.submit(screen.getByTestId('tries-form')) })
    expect(people.addEntry).toHaveBeenCalledWith(ASHUTOSH_ID, { kind: 'try', way: 'trader', data: { what: 'Swing trade', result: 'Failed' } })
    expect(screen.getByTestId('tries-log').textContent).toContain('Swing trade')
  })
  it('the daily check-in is saved in the history and the Dashboard then shows it', async () => {
    await open(); fireEvent.click(screen.getByTestId('nav-checkin'))
    fireEvent.change(screen.getByLabelText('How I feel'), { target: { value: '4 · Good' } }); fireEvent.change(screen.getByLabelText('Hours I worked'), { target: { value: '5' } }); fireEvent.change(screen.getByLabelText('My plan for tomorrow'), { target: { value: 'Film' } })
    await act(async () => { fireEvent.submit(screen.getByTestId('checkin-form')) })
    expect(people.addEntry).toHaveBeenCalledWith(ASHUTOSH_ID, { kind: 'checkin', data: { feeling: '4 · Good', hours: 5, tomorrow: 'Film' } })
    expect(screen.getByTestId('checkin-history').textContent).toContain('Film')
    fireEvent.click(screen.getByTestId('nav-dashboard')); expect(screen.getByTestId('dash-today').textContent).toContain('feeling 4 · Good')
  })
  it('the Dashboard adds up the income written on the ways and counts the ways earning', async () => {
    data.values = { 'content.status': 'Earning', 'content.monthly-income': '1,200', 'trader.status': 'Trying', 'trader.monthly-income': '300' }
    await open()
    expect(screen.getByTestId('dash-stats').textContent).toContain('1,500'); expect(screen.getByTestId('dash-stats').textContent).toContain('1 trying')
  })
  it('the stages and targets can be written on Targets and wishes', async () => {
    await open(); fireEvent.click(screen.getByTestId('nav-targets'))
    expect(screen.getByTestId('stages-editor').textContent).toContain('Stage 5')
    fireEvent.change(screen.getByLabelText('Target'), { target: { value: '100k followers' } }); await act(async () => { fireEvent.submit(screen.getByTestId('target-form')) })
    expect(people.addEntry).toHaveBeenCalledWith(ASHUTOSH_ID, { kind: 'target', data: { text: '100k followers', done: false } })
  })
  it('Thiago\u2019s page is full from the start: his income, ways, history and profiles', async () => {
    data = { values: defaultsOf(THIAGO_ID), entries: seedEntriesOf(THIAGO_ID) as never }
    render(<PersonHomePage id={THIAGO_ID} name="Thiago Barbosa Lima" />); await act(async () => undefined)
    expect(screen.getByTestId('dash-stats').textContent).toContain('2,140'); expect(screen.getByTestId('dash-stats').textContent).toContain('1 trying'.replace('1', '5'))
    expect(screen.getByTestId('dash-today').textContent).toContain('Plan: Start level three')
    fireEvent.click(screen.getByTestId('nav-content')); expect(screen.getByTestId('answer-content.1.handle').textContent).toContain('@thiagolima.games')
    fireEvent.click(screen.getByTestId('nav-tries')); expect(screen.getByTestId('tries-log').textContent).toContain('Dropshipping')
  })
})
