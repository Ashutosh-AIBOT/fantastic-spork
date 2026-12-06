// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CardMascot } from '../../src/renderer/src/components/smart-ai/CardMascot'

afterEach(cleanup)

const TAP_WAIT_MS = 340 // > the 320ms single/double/triple-click detection window

function stubApi(agentAsk: ReturnType<typeof vi.fn>): void {
  Object.assign(window, {
    api: {
      collections: {
        agentAsk,
        xomniVoiceAudioOutputs: vi.fn().mockResolvedValue({ ok: false }),
        xomniVoiceGet: vi.fn().mockResolvedValue({ ok: false }),
        xomniVoiceModelsStatus: vi.fn().mockResolvedValue({ ok: false }),
        onXomniVoiceDownloadProgress: vi.fn(() => () => undefined),
        onXomniVoiceStream: vi.fn(() => () => undefined)
      }
    }
  })
}

/** `clicks` taps with no movement (pointerdown+pointerup at the same spot), then waits out the click-count detection window so the resulting single/double/triple-click action fires. Real timers only. */
async function tapOrb(clicks = 1): Promise<void> {
  const toggle = screen.getByTestId('card-mascot-toggle')
  for (let i = 0; i < clicks; i++) {
    fireEvent.pointerDown(toggle, { button: 0, clientX: 100, clientY: 100 })
    fireEvent.pointerUp(window, { clientX: 100, clientY: 100 })
  }
  await new Promise((resolve) => setTimeout(resolve, TAP_WAIT_MS))
}

/** Opens the chat popover (double-click) and waits out the detection window, ready for further interaction. */
async function openChat(): Promise<void> { await tapOrb(2) }

describe('CardMascot: the floating assistant bubble that stays over every page inside a card', () => {
  afterEach(() => localStorage.clear())

  it('is closed by default and shows no popover', () => {
    stubApi(vi.fn())
    render(<CardMascot scope="card" id="c1" title="Freelance Card" />)
    expect(screen.getByTestId('card-mascot-toggle')).toBeTruthy()
    expect(screen.queryByTestId('card-mascot-popover')).toBeNull()
  })

  it('a double-click opens the chat/voice popover directly; asks a quick question and shows the answer; closes on the × button', async () => {
    const agentAsk = vi.fn(async () => ({ ok: true, value: { answer: 'All agents are healthy.', steps: [], ai: true } }))
    stubApi(agentAsk)
    render(<CardMascot scope="card" id="c1" title="Freelance Card" />)
    await openChat()
    expect(screen.getByTestId('card-mascot-popover')).toBeTruthy()

    fireEvent.change(screen.getByTestId('card-mascot-input'), { target: { value: 'Is anything failing?' } })
    fireEvent.click(screen.getByTestId('card-mascot-send'))
    await waitFor(() => expect(screen.getByTestId('card-mascot-answer').textContent).toBe('All agents are healthy.'))
    expect(agentAsk).toHaveBeenCalledWith({ scope: 'card', id: 'c1', message: 'Is anything failing?' })

    fireEvent.click(screen.getByRole('button', { name: /close/i }))
    expect(screen.queryByTestId('card-mascot-popover')).toBeNull()
  })

  it('never sends an empty or whitespace-only question', async () => {
    const agentAsk = vi.fn()
    stubApi(agentAsk)
    render(<CardMascot scope="card" id="c1" title="Freelance Card" />)
    await openChat()
    expect((screen.getByTestId('card-mascot-send') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(screen.getByTestId('card-mascot-input'), { target: { value: '   ' } })
    expect((screen.getByTestId('card-mascot-send') as HTMLButtonElement).disabled).toBe(true)
    expect(agentAsk).not.toHaveBeenCalled()
  })

  it('shows "offline" when the agent cannot be reached at all (network-level failure), not "error" (an app-level no)', async () => {
    const agentAsk = vi.fn(async () => { throw new Error('ECONNREFUSED') })
    stubApi(agentAsk)
    render(<CardMascot scope="card" id="c1" title="Freelance Card" />)
    await openChat()
    fireEvent.change(screen.getByTestId('card-mascot-input'), { target: { value: 'ping' } })
    fireEvent.click(screen.getByTestId('card-mascot-send'))
    await waitFor(() => expect(screen.getByTestId('mascot-avatar').getAttribute('data-expression')).toBe('offline'))
  })

  it('shows "surprised" when the answer itself flags thin evidence (weak: true)', async () => {
    const agentAsk = vi.fn(async () => ({ ok: true, value: { answer: 'Probably fine.', steps: [], ai: true, weak: true } }))
    stubApi(agentAsk)
    render(<CardMascot scope="card" id="c1" title="Freelance Card" />)
    await openChat()
    fireEvent.change(screen.getByTestId('card-mascot-input'), { target: { value: 'Is it fine?' } })
    fireEvent.click(screen.getByTestId('card-mascot-send'))
    await waitFor(() => expect(screen.getByTestId('mascot-avatar').getAttribute('data-expression')).toBe('surprised'))
  })

  it('falls asleep after being left untouched for a while, and wakes back up on the next interaction', () => {
    vi.useFakeTimers()
    stubApi(vi.fn())
    render(<CardMascot scope="card" id="c1" title="Freelance Card" />)
    expect(screen.getByTestId('mascot-avatar').getAttribute('data-expression')).toBe('idle')
    act(() => { vi.advanceTimersByTime(3 * 60_000 + 30_000) })
    expect(screen.getByTestId('mascot-avatar').getAttribute('data-expression')).toBe('sleepy')
    act(() => {
      fireEvent.pointerDown(screen.getByTestId('card-mascot-toggle'), { button: 0, clientX: 100, clientY: 100 })
      fireEvent.pointerUp(window, { clientX: 100, clientY: 100 })
      vi.advanceTimersByTime(350)
    })
    expect(screen.getByTestId('mascot-avatar').getAttribute('data-expression')).not.toBe('sleepy')
    vi.useRealTimers()
  })

  it('a press-and-drag moves it directly within the card\'s own screen area and does not open the popover', () => {
    stubApi(vi.fn())
    render(<CardMascot scope="card" id="c1" title="Freelance Card" />)
    const toggle = screen.getByTestId('card-mascot-toggle')
    fireEvent.pointerDown(toggle, { button: 0, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(window, { clientX: 260, clientY: 40 })
    fireEvent.pointerUp(window, { clientX: 260, clientY: 40 })
    expect(screen.queryByTestId('card-mascot-popover')).toBeNull()
    const style = screen.getByTestId('card-mascot').style
    expect(style.left).not.toBe('')
    expect(style.top).not.toBe('')
    expect(JSON.parse(localStorage.getItem('cosmic:mascot-pos')!)).toMatchObject({ left: expect.any(Number), top: expect.any(Number) })
  })

  it('a single click picks it up so it follows the pointer with no button held, and the next click puts it down and remembers the spot', async () => {
    stubApi(vi.fn())
    render(<CardMascot scope="card" id="c1" title="Freelance Card" />)
    await tapOrb(1)
    fireEvent.pointerMove(window, { clientX: 300, clientY: 150 })
    const movedStyle = screen.getByTestId('card-mascot').style
    expect(movedStyle.left).not.toBe('')
    // one more click (anywhere) drops it where it now is
    fireEvent.pointerDown(screen.getByTestId('card-mascot-toggle'), { button: 0, clientX: 300, clientY: 150 })
    expect(JSON.parse(localStorage.getItem('cosmic:mascot-pos')!)).toMatchObject({ left: expect.any(Number), top: expect.any(Number) })
    expect(screen.queryByTestId('card-mascot-popover')).toBeNull()
  })

  it('a triple-click opens the resize panel, where the slider changes its size and "Fill the screen" toggles a big size and back', async () => {
    stubApi(vi.fn())
    render(<CardMascot scope="card" id="c1" title="Freelance Card" />)
    await tapOrb(3)
    expect(screen.getByTestId('card-mascot-edit')).toBeTruthy()

    const before = Number(screen.getByTestId('card-mascot-size-slider').getAttribute('value'))
    fireEvent.change(screen.getByTestId('card-mascot-size-slider'), { target: { value: String(before + 40) } })
    expect(Number(screen.getByTestId('card-mascot-size-slider').getAttribute('value'))).toBe(before + 40)

    fireEvent.click(screen.getByTestId('card-mascot-fullscreen-toggle'))
    expect(screen.getByText(/Back to normal size/)).toBeTruthy()
    fireEvent.click(screen.getByTestId('card-mascot-fullscreen-toggle'))
    expect(screen.getByText(/Fill the screen/)).toBeTruthy()
  })
})
