// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NewWorkspaceWindow } from '../../src/renderer/src/components/browser/nav-mode'

afterEach(cleanup)

describe('New Working Space window', () => {
  it('explains what a working space is and what you get inside', () => {
    render(<NewWorkspaceWindow onCreate={vi.fn()} onClose={vi.fn()} />)
    const info = screen.getByTestId('workspace-info')
    expect(info.textContent).toMatch(/What is a working space\?/)
    for (const word of ['Profiles', 'Cards', 'Domains', 'Isolation']) expect(info.textContent).toContain(word)
  })
  it('needs a name: disabled with a hint until typed, then creates by that name and closes', async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined); const onClose = vi.fn()
    render(<NewWorkspaceWindow onCreate={onCreate} onClose={onClose} />)
    const submit = screen.getByTestId('new-workspace-submit') as HTMLButtonElement
    expect(submit.disabled).toBe(true)
    expect(screen.getByTestId('new-workspace-hint').textContent).toMatch(/Type a name/)
    fireEvent.change(screen.getByLabelText('Working space name'), { target: { value: 'Acme Studio' } })
    expect(submit.disabled).toBe(false)
    await act(async () => { fireEvent.click(submit) })
    expect(onCreate).toHaveBeenCalledWith('Acme Studio')
    expect(onClose).toHaveBeenCalled()
  })
  it('shows an error from creating and stays open; Escape closes', async () => {
    const onCreate = vi.fn().mockRejectedValue(new Error('Name taken')); const onClose = vi.fn()
    render(<NewWorkspaceWindow onCreate={onCreate} onClose={onClose} />)
    fireEvent.change(screen.getByLabelText('Working space name'), { target: { value: 'A' } })
    await act(async () => { fireEvent.click(screen.getByTestId('new-workspace-submit')) })
    expect((await screen.findByRole('alert')).textContent).toBe('Name taken')
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })
})
