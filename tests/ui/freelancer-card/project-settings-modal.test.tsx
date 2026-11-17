// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { ModalShell } from '../../../src/renderer/src/layout/ModalShell'
import { ProjectSettingsModal } from '../../../src/renderer/src/layout/ProjectSettingsModal'
import ProjectSettingsTab from '../../../src/cards-collection/freelancer/renderer/ProjectSettingsTab'
import type { DashboardProject } from '../../../src/shared/dashboard-contract'

const project = { id: 'p1', profileId: 'pf', name: 'Acme', clientName: 'C', teamId: 'T1', appId: 'slack', tokenSource: 'manual', monitors: [], createdAt: '' } as unknown as DashboardProject

beforeAll(() => {
  const noop = vi.fn().mockResolvedValue({})
  window.api = new Proxy({}, { get: () => new Proxy({}, { get: () => noop }) }) as never
})
afterEach(cleanup)

const navLabels = (): string[] => screen.getAllByRole('tab').map((t) => (t.textContent ?? '').replace(/^[^A-Za-z]+/, '').trim())

describe('F06: one project settings page', () => {
  it('the right-rail modal shows the SAME sections as the navbar page', () => {
    render(<ProjectSettingsTab project={project} />)
    const inline = navLabels()
    cleanup()
    render(<ProjectSettingsModal project={project} onClose={() => undefined} />)
    expect(navLabels()).toEqual(inline)
  })

  it('keeps every section the two old pages offered: schedule and engine (Sources), channels, rules (Dashboard), AI, documents, danger zone', () => {
    render(<ProjectSettingsModal project={project} onClose={() => undefined} />)
    const labels = navLabels().join('|')
    for (const need of ['General', 'AI Configuration', 'Documents', 'Sources', 'Channels', 'Schedule', 'Dashboard', 'Danger']) expect(labels, need).toContain(need)
  })

  it('is a labelled modal dialog for the card and closes by button, Escape and backdrop', () => {
    const onClose = vi.fn()
    const bounds = vi.fn()
    window.addEventListener('layout-bounds-change', bounds)
    render(<ProjectSettingsModal project={project} onClose={onClose} />)
    expect(screen.getByRole('dialog', { name: 'Project Settings' }).getAttribute('aria-modal')).toBe('true')
    expect(screen.getByText('Acme', { selector: '.suite-modal-project' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    fireEvent.keyDown(window, { key: 'Escape' })
    fireEvent.mouseDown(document.querySelector('.suite-modal-backdrop') as HTMLElement)
    expect(onClose).toHaveBeenCalledTimes(3)
    expect(bounds).toHaveBeenCalledTimes(3)
    window.removeEventListener('layout-bounds-change', bounds)
  })
})

describe('ModalShell', () => {
  it('renders title, optional icon and children; a click inside does not close it', () => {
    const onClose = vi.fn()
    render(<ModalShell title="Logs" icon="📜" onClose={onClose}><p>body</p></ModalShell>)
    fireEvent.mouseDown(screen.getByText('body'))
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'Logs' })).toBeTruthy()
  })
})
