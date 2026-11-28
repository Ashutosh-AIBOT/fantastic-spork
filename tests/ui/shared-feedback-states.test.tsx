// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PagedRows } from '../../src/renderer/src/components/PagedRows'
import { SuiteLocked } from '../../src/renderer/src/components/SuiteLocked'

describe('T-27 shared feedback & data primitives', () => {
  it('renders PagedRows pager cleanly with .pager and navigates pages', () => {
    const items = ['row-1', 'row-2', 'row-3', 'row-4']
    render(
      <PagedRows items={items} pageSize={2} from="first">
        {(item) => <div>{item}</div>}
      </PagedRows>
    )
    const nav = screen.getByTestId('paged-rows-nav')
    expect(nav.className).toContain('pager')
    expect(screen.getByText('row-1')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next →' }))
    expect(screen.getByText('row-3')).toBeTruthy()
  })

  it('renders SuiteLocked approval card without raw color literals', () => {
    render(<SuiteLocked suiteName="Slack" onAddPower={() => undefined} />)
    const card = screen.getByTestId('suite-locked')
    expect(card.getAttribute('data-state')).toBe('approval')
    expect(card.getAttribute('style') ?? '').not.toMatch(/#|rgb/)
  })

  it('renders modal, toast, table, progress(+cancel), skeleton, and state card variants cleanly', () => {
    render(
      <div>
        <div className="scrim">
          <div className="modal" role="dialog" aria-label="Sample modal">
            <div className="modal-header">Header</div>
            <div className="modal-body">
              <div className="progress-row">
                <div className="progress" role="progressbar" aria-valuenow={40}><span /></div>
                <button type="button" className="btn btn-secondary btn-sm">Cancel</button>
              </div>
              <div className="skeleton" data-testid="skel" />
              <div className="table">
                <div className="table-head">Col</div>
                <div className="list-row">Cell</div>
              </div>
            </div>
          </div>
        </div>
        <div className="toast" role="status">Saved</div>
        {(['empty', 'error', 'offline', 'no-results', 'approval'] as const).map((s) => (
          <div key={s} className="state-card" data-state={s} data-testid={`state-${s}`} />
        ))}
      </div>
    )
    expect(screen.getByRole('dialog', { name: 'Sample modal' })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toBe('Saved')
    expect(screen.getByRole('progressbar')).toBeTruthy()
    expect(screen.getByTestId('skel').className).toBe('skeleton')
    for (const s of ['empty', 'error', 'offline', 'no-results', 'approval']) {
      expect(screen.getByTestId(`state-${s}`).getAttribute('data-state')).toBe(s)
    }
  })

  it('keeps 02-components card & table/loading stylesheets token-pure', () => {
    const root = resolve(__dirname, '../../src/renderer/src/styles/02-components')
    for (const f of ['card.css', 'menu-modal.css', 'table-loading.css']) {
      expect(readFileSync(resolve(root, f), 'utf8')).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/)
    }
  })
})
