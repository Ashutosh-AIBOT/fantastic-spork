// @vitest-environment jsdom
import React from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CardActivityList, groupActivityByDayMinute } from '../../src/renderer/src/components/smart-ai/person/CardActivityList'
import type { ActivityEvent } from '../../src/shared/card-activity'

const at = (iso: string, extra: Partial<ActivityEvent> = {}): ActivityEvent =>
  ({ t: Date.parse(iso), cardId: 'c1', level: 'L12', kind: 'click', tz: 'UTC', tzOffsetMin: 0, skewMs: 0, ...extra }) as ActivityEvent

describe('P11 log list: sticky day headers, minute groups, newest first', () => {
  it('groups by day and minute, newest first, using the corrected time', () => {
    const g = groupActivityByDayMinute([
      at('2026-11-26T23:59:10Z'),
      at('2026-11-27T10:00:05Z'),
      at('2026-11-27T10:00:40Z'),
      at('2026-11-27T10:01:00Z'),
      // system clock 2 s slow: the corrected time moves it to the next day
      at('2026-11-26T23:59:59Z', { skewMs: 2000 })
    ])
    expect(g.map((d) => d.day)).toEqual(['2026-11-27', '2026-11-26'])
    expect(g[0]!.minutes.map((m) => [m.minute, m.events.length])).toEqual([['10:01', 1], ['10:00', 2], ['00:00', 1]])
    expect(g[1]!.minutes.map((m) => m.minute)).toEqual(['23:59'])
  })

  it('renders one header per day with its count, and an empty-state line', () => {
    const { rerender } = render(<CardActivityList events={[at('2026-11-27T10:00:05Z'), at('2026-11-26T08:00:00Z')]} />)
    expect(screen.getByTestId('activity-day-2026-11-27').textContent).toContain('2026-11-27 · 1 events')
    expect(screen.getByTestId('activity-day-2026-11-26')).toBeTruthy()
    rerender(<CardActivityList events={[]} />)
    expect(screen.getByText('Nothing recorded for this filter.')).toBeTruthy()
  })
})
