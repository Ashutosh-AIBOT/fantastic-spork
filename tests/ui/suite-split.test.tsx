// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SuiteSplit } from '../../src/renderer/src/layout/SuiteSplit'

afterEach(cleanup)
const embed = <div data-testid="embed">site</div>
const agent = <div data-testid="agent">agent</div>

describe('Split button for a tab with its own agent', () => {
  it('normal: the site only', () => {
    render(<SuiteSplit mode="normal" ratio={50} onRatio={() => undefined} embed={embed} agent={agent} />)
    expect(screen.getByTestId('embed')).toBeTruthy(); expect(screen.queryByTestId('agent')).toBeNull()
  })
  it('split: the site and the agent side by side', () => {
    render(<SuiteSplit mode="split" ratio={40} onRatio={() => undefined} embed={embed} agent={agent} />)
    expect(screen.getByTestId('suite-split')).toBeTruthy(); expect(screen.getByTestId('embed')).toBeTruthy(); expect(screen.getByTestId('agent')).toBeTruthy()
    expect(screen.getByRole('separator')).toBeTruthy()
  })
  it('agent: the agent alone (the site is kept hidden, not removed)', () => {
    render(<SuiteSplit mode="agent" ratio={50} onRatio={() => undefined} embed={embed} agent={agent} />)
    expect(screen.getByTestId('suite-agent-only')).toBeTruthy(); expect(screen.getByTestId('agent')).toBeTruthy()
    expect(screen.getByTestId('embed').parentElement?.style.display).toBe('none')
  })
  it('a tab without an agent always shows just the site', () => {
    render(<SuiteSplit mode="split" ratio={50} onRatio={() => undefined} embed={embed} agent={null} />)
    expect(screen.getByTestId('embed')).toBeTruthy(); expect(screen.queryByTestId('suite-split')).toBeNull()
  })
})
