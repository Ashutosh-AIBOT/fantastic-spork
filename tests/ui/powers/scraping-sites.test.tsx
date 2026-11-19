// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AddPowerPage } from '../../../src/cards-collection/freelancer/renderer/add-power/AddPowerPage'

const project: any = { id: 'p1', name: 'Acme' }
const site = (id: string, name: string, on: boolean, status = 'pending') => ({ id, name, host: `${id}.org`, status, on })
let view: any, sites: any[], toggle: ReturnType<typeof vi.fn>
const respond = () => ({ ok: true, value: view })

beforeEach(() => {
  view = { projectId: 'p1', overrides: {}, groups: { 6: { on: 0, total: 2000 } }, domains: { 31: { on: 0, total: 3 } } }
  sites = [site('arxiv', 'arXiv', false), site('mit', 'MIT News', false), site('bad', 'Blocked Site', false, 'blocked')]
  toggle = vi.fn(async ({ key, on }: any) => {
    if (key === 's:arxiv') { sites[0].on = on; view = { ...view, overrides: { 's:arxiv': 'on' }, domains: { 31: { on: 1, total: 3 } } } } else view = { ...view, domains: { 31: { on: on ? 3 : 0, total: 3 } } }
    return respond()
  })
  ;(window as any).api = { collections: {
    powersList: vi.fn().mockResolvedValue({ ok: true, value: { projectId: 'p1', gated: true, powers: [] } }), powersSet: vi.fn(),
    scrapingView: vi.fn(async () => respond()), scrapingSites: vi.fn(async () => ({ ok: true, value: sites })), scrapingToggle: toggle
  } }
})
afterEach(() => cleanup())

const openDomain = async () => {
  render(<AddPowerPage project={project} />)
  fireEvent.click((await screen.findAllByRole('button', { name: /^domains-scrapper/ }))[0])
  fireEvent.click(within(await screen.findByTestId('folder-06-technology')).getByRole('button'))
  expect(await screen.findByTestId('group-domains')).toBeTruthy()
}

describe('Add Power: websites, domains and groups', () => {
  it('a group page lists its domains with counts and a switch for the whole group', async () => {
    await openDomain()
    expect(screen.getByText('0 of 2000 websites on')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('All websites of this group'))
    await waitFor(() => expect(toggle).toHaveBeenCalledWith({ projectId: 'p1', key: 'g:06', on: true }))
    expect(within(screen.getByTestId('domain-31')).getByText('3 of 3')).toBeTruthy()
  })
  it('a domain page lists every website with its own switch; one switch changes one website', async () => {
    await openDomain()
    fireEvent.click(within(screen.getByTestId('domain-31')).getByRole('button', { name: /artificial intelligence/ }))
    expect(await screen.findByTestId('site-arxiv')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('arXiv follow'))
    await waitFor(() => expect(toggle).toHaveBeenCalledWith({ projectId: 'p1', key: 's:arxiv', on: true }))
    await waitFor(() => expect(screen.getByLabelText('arXiv follow').getAttribute('aria-checked')).toBe('true'))
    expect(screen.getByLabelText('All websites of this domain').getAttribute('aria-checked')).toBe('mixed')
    expect(screen.getByText('1 of 3 on')).toBeTruthy()
  })
  it('the top switch of a domain turns all its websites on; a blocked site stays locked', async () => {
    await openDomain()
    fireEvent.click(within(screen.getByTestId('domain-31')).getByRole('button', { name: /artificial intelligence/ }))
    await screen.findByTestId('site-arxiv')
    expect((screen.getByLabelText('Blocked Site follow') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByLabelText('All websites of this domain'))
    await waitFor(() => expect(toggle).toHaveBeenCalledWith({ projectId: 'p1', key: 'd:031', on: true }))
  })
  it('searches and filters the websites', async () => {
    await openDomain()
    fireEvent.click(within(screen.getByTestId('domain-31')).getByRole('button', { name: /artificial intelligence/ }))
    await screen.findByTestId('site-arxiv')
    fireEvent.change(screen.getByLabelText('Search websites'), { target: { value: 'mit' } })
    expect(screen.queryByTestId('site-arxiv')).toBeNull()
    expect(screen.getByTestId('site-mit')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Search websites'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Show'), { target: { value: 'on' } })
    expect(screen.getByText('Nothing matches.')).toBeTruthy()
  })
})
