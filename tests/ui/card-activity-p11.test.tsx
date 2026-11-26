// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { CardActivityRow } from '../../src/renderer/src/components/smart-ai/person/CardActivityRow'
import type { ActivityEvent } from '../../src/shared/card-activity'

describe('CardActivityRow UI (P11)', () => {
  it('renders time, collapsed Earth hierarchy chip, method, outcome pill, and expandable error trace', () => {
    const evt: ActivityEvent = {
      t: Date.UTC(2026, 10, 26, 10, 0, 0, 456),
      tz: 'UTC',
      tzOffsetMin: 0,
      skewMs: 4200,
      kind: 'error',
      cardId: 'proj-1',
      level: 'L12',
      path: [
        { level: 'L1', id: 'L1:the-void', name: 'The Void' },
        { level: 'L6', id: 'L6:earth', name: 'Earth' },
        { level: 'L12', id: 'proj-1', name: 'Orbit App' }
      ],
      source: { layer: 'main', method: 'vault.unlock' },
      outcome: 'error',
      durationMs: 125,
      error: {
        name: 'VaultError',
        message: 'Invalid passphrase',
        code: 'E_AUTH',
        stack: 'VaultError: Invalid passphrase\n  at ~/src/main/vault.ts:12:5'
      }
    }

    render(<CardActivityRow event={evt} />)
    expect(screen.getByTestId('activity-row-error')).toBeTruthy()
    expect(screen.getByTestId('activity-time').textContent).toContain('10:00:04.656')
    expect(screen.getByTestId('activity-skew-badge').textContent).toContain('clock off by 4.2 s')
    expect(screen.getByTestId('activity-path-collapsed').textContent).toBe('…')
    expect(screen.getByTestId('activity-path').textContent).toContain('L6:Earth')
    expect(screen.getByTestId('activity-path').textContent).toContain('L12:Orbit App')
    expect(screen.getByTestId('activity-outcome').textContent).toBe('error')

    fireEvent.click(screen.getByTestId('activity-error-toggle'))
    expect(screen.getByTestId('activity-error-details').textContent).toContain('VaultError (E_AUTH)')
    expect(screen.getByTestId('activity-error-details').textContent).toContain('vault.ts:12:5')
  })
})
