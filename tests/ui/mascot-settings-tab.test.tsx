// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MascotTab } from '../../src/cards-collection/freelancer/renderer/settings/global/MascotTab'
import { DEFAULT_APP_SETTINGS } from '../../src/shared/contracts/app/app-settings'

afterEach(cleanup)

describe('Settings → Mascot: turn the floating assistant on/off and pick its colour package', () => {
  it('shows the toggle checked by default and a swatch per colour package', () => {
    const onChangeSettings = vi.fn()
    render(<MascotTab c={{ settings: DEFAULT_APP_SETTINGS, onChangeSettings } as never} />)
    expect((screen.getByTestId('mascot-enabled-toggle') as HTMLInputElement).checked).toBe(true)
    expect(screen.getByTestId('mascot-pack-purple')).toBeTruthy()
    expect(screen.getByTestId('mascot-pack-blue')).toBeTruthy()
    expect(screen.getByTestId('mascot-pack-teal')).toBeTruthy()
    expect(screen.getByTestId('mascot-pack-pink')).toBeTruthy()
    expect(screen.getByTestId('mascot-pack-orange')).toBeTruthy()
    expect(screen.getByTestId('mascot-pack-green')).toBeTruthy()
  })

  it('toggling off calls onChangeSettings with mascotEnabled: false', () => {
    const onChangeSettings = vi.fn()
    render(<MascotTab c={{ settings: DEFAULT_APP_SETTINGS, onChangeSettings } as never} />)
    fireEvent.click(screen.getByTestId('mascot-enabled-toggle'))
    expect(onChangeSettings).toHaveBeenCalledWith({ mascotEnabled: false })
  })

  it('picking a pack calls onChangeSettings with that pack id', () => {
    const onChangeSettings = vi.fn()
    render(<MascotTab c={{ settings: DEFAULT_APP_SETTINGS, onChangeSettings } as never} />)
    fireEvent.click(screen.getByTestId('mascot-pack-teal'))
    expect(onChangeSettings).toHaveBeenCalledWith({ mascotPack: 'teal' })
  })
})
