// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { NewestBoard, newestOf } from '../../src/cards-collection/freelancer/renderer/system/NewestBoard'

afterEach(cleanup)
const NOW = Date.parse('2026-11-22T12:00:00Z')
const job = (title: string, at: string, extra: object = {}) => ({ title, url: `https://x.test/${title}`, publishedAt: at, snippet: '', fetchedAt: '2026-11-22T11:00:00Z', ...extra })
const items = { 'jb-stripe': [job('Backend engineer', '2026-11-22T11:50:00Z', { company: 'Stripe', location: 'Remote' }), job('Old role', '2026-11-20T10:00:00Z', { company: 'Stripe' })], 'jb-remote-ok': [job('Designer', '2026-11-22T11:58:00Z', { company: 'Acme', location: 'Worldwide' })], 'techcrunch': [job('Not a job', '2026-11-22T11:59:00Z')] }

describe('NewestBoard', () => {
  it('lists only the jobs and leads websites, newest first by their own time', () => {
    expect(newestOf(items).map((r) => r.title)).toEqual(['Designer', 'Backend engineer', 'Old role'])
  })
  it('shows junior jobs by default, with the apply link, age and company, and the best-match heading', () => {
    const jr = { 'jb-stripe': [job('Junior Backend Engineer', '2026-11-22T11:50:00Z', { company: 'Stripe', location: 'Remote' }), job('Principal Staff Engineer', '2026-11-22T11:58:00Z', { company: 'Stripe' })], techcrunch: [job('Not a job', '2026-11-22T11:59:00Z')] }
    render(<NewestBoard items={jr} names={{ 'jb-stripe': 'Stripe' }} now={NOW} />)
    expect(screen.getByTestId('newest-board').textContent).toContain('Newest & Best Match (1/2)')
    const rows = screen.getAllByTestId('newest-row'); expect(rows).toHaveLength(1)
    expect(rows[0]!.textContent).toContain('Junior Backend Engineer'); expect(rows[0]!.textContent).toContain('Stripe'); expect(rows[0]!.textContent).toContain('10m ago')
    expect(rows[0]!.querySelector('a')!.getAttribute('href')).toBe('https://x.test/Junior Backend Engineer')
  })
  it('shows leads, and shows nothing for other cards', () => {
    render(<NewestBoard items={{ 'ld-freelancer-com': [job('Build a site', '2026-11-22T11:00:00Z')] }} names={{ 'ld-freelancer-com': 'Freelancer.com' }} now={NOW} />)
    expect(screen.getByTestId('newest-row').textContent).toContain('Build a site'); expect(screen.getByTestId('newest-row').textContent).toContain('1h ago')
    cleanup(); render(<NewestBoard items={{ techcrunch: [job('x', '2026-11-22T11:00:00Z')] }} names={{}} now={NOW} />); expect(screen.queryByTestId('newest-board')).toBeNull()
  })
  it('a level card shows only the jobs of that level', () => {
    const lv = { 'jb-stripe': [job('Software Engineering Intern', '2026-11-22T11:50:00Z', { company: 'Stripe' }), job('Senior Backend Engineer', '2026-11-22T11:40:00Z', { company: 'Stripe' }), job('Backend Engineer', '2026-11-22T11:30:00Z', { company: 'Stripe' })] }
    expect(newestOf(lv, 15, 1).map((r) => r.title)).toEqual(['Software Engineering Intern']); expect(newestOf(lv, 15, 4).map((r) => r.title)).toEqual(['Senior Backend Engineer']); expect(newestOf(lv, 15, null)).toHaveLength(3)
    render(<NewestBoard items={lv} names={{}} now={NOW} level={4} />); expect(screen.getAllByTestId('newest-row')).toHaveLength(1)
  })
})
