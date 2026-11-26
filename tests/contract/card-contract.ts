import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BASE_CARD_LEVELS, createFromLevelBase, type CardLevelId } from '../../src/shared/card-levels'
import { startActivityCapture } from '../../src/renderer/src/lib/activity/capture'
import { cardContextOf, type ViewState } from '../../src/renderer/src/lib/activity/card-context'
import { ensureActivityCapture, useCardActivity } from '../../src/renderer/src/lib/activity/use-card-activity'
import { installFakeApi } from './fake-api'

export interface CardContractSubject {
  level: CardLevelId
  cardId: string
  label: string
  render: () => React.JSX.Element
  renderTabs?: () => React.JSX.Element
  /** How the app describes this card on screen (AppViewRouter → useCardActivity). Required: it is how the log finds the card. */
  view: ViewState
  inheritTodo?: string
  knownFailure?: string
}

/**
 * Shared contract test suite run automatically for every card level (L1–L12) and project card type.
 * Verifies render safety, level tabs, level-base inheritance, its own log id, click attribution, open/close on arrive/leave, and zero console.error.
 */
export function describeCardContract(subject: CardContractSubject): void {
  describe(`${subject.level} · ${subject.label}`, () => {
    let errSpy: ReturnType<typeof vi.spyOn>

    beforeEach(() => {
      installFakeApi()
      errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    })

    afterEach(() => {
      cleanup()
      errSpy.mockRestore()
    })

    it('renders without throwing and emits no console.error', () => {
      const { container } = render(subject.render())
      expect(container.firstElementChild).toBeTruthy()
      expect(errSpy).not.toHaveBeenCalled()
    })

    if (subject.knownFailure) {
      it.fails(`shows level tabs from BASE_CARD_LEVELS[${subject.level}] (${subject.knownFailure})`, () => {
        render(
          React.createElement('div', null, subject.renderTabs ? subject.renderTabs() : null, subject.render())
        )
        const btns = screen.getAllByRole('button').map((b) => b.textContent || b.getAttribute('aria-label') || '')
        expect(btns.some((t) => /overview|dashboard/i.test(t))).toBe(true)
        expect(btns.some((t) => /about/i.test(t))).toBe(true)
        expect(btns.some((t) => /xomni|ai/i.test(t))).toBe(true)
      })
    } else {
      it(`shows level tabs from BASE_CARD_LEVELS[${subject.level}]`, () => {
        render(
          React.createElement('div', null, subject.renderTabs ? subject.renderTabs() : null, subject.render())
        )
        const btns = screen.getAllByRole('button').map((b) => b.textContent || b.getAttribute('aria-label') || '')
        expect(btns.some((t) => /overview|dashboard/i.test(t))).toBe(true)
        expect(btns.some((t) => /about/i.test(t))).toBe(true)
        expect(btns.some((t) => /xomni|ai/i.test(t))).toBe(true)
      })
    }

    if (subject.inheritTodo) {
      it.todo(`inherits blueprint fields from ${subject.level} base (${subject.inheritTodo})`)
    } else {
      it(`inherits blueprint fields from ${subject.level} base`, () => {
        const entity = createFromLevelBase(subject.level, { name: subject.label })
        expect(entity.level).toBe(subject.level)
        expect(entity.inheritsFrom).toBe(subject.level)
        expect(entity.tabs.map((t) => t.id)).toEqual(BASE_CARD_LEVELS[subject.level].defaultTabs.map((t) => t.id))
      })
    }

    it('attributes a click inside to this card’s activity log', async () => {
      const sent: Array<{ kind: string; cardId: string; level: string; path?: Array<{ level: string; id: string }> }> = []
      const cap = startActivityCapture({
        send: (batch) => sent.push(...batch),
        context: () => ({
          cardId: subject.cardId,
          level: subject.level,
          label: subject.label,
          path: subject.level === 'app' ? undefined : [{ level: subject.level, id: subject.cardId, name: subject.label }]
        })
      })
      try {
        render(
          React.createElement('div', { 'data-card-id': subject.cardId, 'data-card-level': subject.level }, subject.render())
        )
        const btn = screen.getAllByRole('button')[0]!
        await act(async () => { fireEvent.click(btn) })
        cap.flush()
        expect(sent.some((e) => {
          if (e.kind !== 'click' || e.cardId !== subject.cardId || e.level !== subject.level) return false
          if (subject.level === 'app') return true
          return e.path?.[e.path.length - 1]?.id === subject.cardId
        })).toBe(true)
      } finally {
        cap.stop()
      }
    })

    it('is its own card in the log: the app maps it to this id and level', () => {
      expect(cardContextOf(subject.view)).toMatchObject({ cardId: subject.cardId, level: subject.level })
    })

    it('logs open on arrival and close when the person leaves it (the real hook, not a hand-written event)', async () => {
      const sent: Array<{ kind: string; cardId: string; level: string }> = []
      const api = (window as unknown as { api: { collections: { activityAppend: (b: unknown[]) => Promise<unknown> } } }).api
      api.collections.activityAppend = async (batch) => { sent.push(...(batch as typeof sent)); return { ok: true, value: batch.length } }
      function Probe({ view }: { view: ViewState }): null { useCardActivity(view); return null }
      const { rerender } = render(React.createElement(Probe, { view: subject.view }))
      rerender(React.createElement(Probe, { view: { specialKind: null } }))
      await act(async () => { ensureActivityCapture()?.flush() })
      expect(sent.some((e) => e.kind === 'open' && e.cardId === subject.cardId && e.level === subject.level)).toBe(true)
      expect(sent.some((e) => e.kind === 'close' && e.cardId === subject.cardId && e.level === subject.level)).toBe(true)
    })
  })
}
