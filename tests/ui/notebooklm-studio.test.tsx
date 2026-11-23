// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NotebookLmStudio, useStudio } from '../../src/All-Scrapping/suites-collection/automation-flows/notebooklm-studio/renderer'

const write = vi.fn()
beforeEach(() => { localStorage.clear(); write.mockReset(); Object.assign(navigator, { clipboard: { writeText: write } }); useStudio.setState({ projectId: '', data: { notebooks: [], jobs: [] }, selected: null }) })
afterEach(cleanup)
const start = (open = vi.fn()): ReturnType<typeof vi.fn> => { render(<NotebookLmStudio projectId="card-1" projectName="Content Card 01" onOpenUrl={open} />); fireEvent.change(screen.getByLabelText('New notebook name'), { target: { value: 'AI agents' } }); fireEvent.click(screen.getByText('+ New notebook')); return open }

describe('NotebookLM Studio', () => {
  it('starts empty, makes a notebook, and keeps it for the card after a reload', () => {
    start(); expect(screen.getAllByTestId('notebook')).toHaveLength(1); fireEvent.change(screen.getByLabelText('Topic'), { target: { value: 'AI agents for shops' } })
    cleanup(); useStudio.setState({ data: { notebooks: [], jobs: [] }, selected: null }); render(<NotebookLmStudio projectId="card-1" projectName="Content Card 01" />)
    expect(screen.getAllByTestId('notebook')[0]!.textContent).toContain('AI agents'); expect(JSON.parse(localStorage.getItem('cosmic:notebooklm:card-1')!).notebooks[0].topic).toBe('AI agents for shops')
    cleanup(); render(<NotebookLmStudio projectId="card-2" projectName="Other" />); expect(screen.queryAllByTestId('notebook')).toHaveLength(0) // another card has its own studio
  })
  it('sources: links and text one per line, duplicates ignored, all links copied, marked added', () => {
    start(); fireEvent.click(screen.getByText('Sources'))
    fireEvent.change(screen.getByLabelText('Sources to add'), { target: { value: 'https://a.test/x\nhttps://youtu.be/y\nmy notes\nhttps://a.test/x' } }); fireEvent.click(screen.getByText('Add to pack'))
    expect(screen.getAllByTestId('source-row')).toHaveLength(3); expect(screen.getByText('3 sources added')).toBeTruthy(); fireEvent.click(screen.getByText('Copy all links (2)')); expect(write).toHaveBeenCalledWith('https://a.test/x\nhttps://youtu.be/y')
    expect(screen.getByText('3 still to add in NotebookLM')).toBeTruthy(); fireEvent.click(screen.getByText('Mark all added')); expect(screen.getByText('0 still to add in NotebookLM')).toBeTruthy()
  })
  it('outputs: the recipe follows the choices, goes to the queue, and the job is prepared (copied and opened) then marked through its states', () => {
    const open = start(); fireEvent.click(screen.getByText('Outputs')); fireEvent.click(screen.getByTestId('output-audio'))
    fireEvent.change(screen.getByLabelText('Format'), { target: { value: 'Debate' } }); expect(screen.getByTestId('recipe-instructions').textContent).toContain('Make a debate (Audio Overview)')
    fireEvent.click(screen.getByTestId('add-job')); expect(screen.getAllByTestId('job')).toHaveLength(1); expect(screen.getByTestId('job-status').textContent).toBe('Planned')
    fireEvent.click(screen.getByTestId('prepare')); expect(write).toHaveBeenCalledWith(expect.stringContaining('Make a debate')); expect(open).toHaveBeenCalledWith('https://notebooklm.google.com'); expect(screen.getByTestId('job-status').textContent).toBe('Prepared')
    fireEvent.click(screen.getByTestId('advance')); expect(screen.getByTestId('job-status').textContent).toBe('Generated'); fireEvent.change(screen.getByLabelText('Result link'), { target: { value: 'https://r.test/1' } }); fireEvent.click(screen.getByTestId('advance')); expect(screen.getByTestId('job-status').textContent).toBe('Published'); expect(screen.queryByTestId('advance')).toBeNull()
  })
  it('a notebook with its address opens that notebook; chat prompts are filled with the topic', () => {
    const open = start(); fireEvent.change(screen.getByLabelText('Topic'), { target: { value: 'AI agents' } }); fireEvent.change(screen.getByLabelText('NotebookLM address'), { target: { value: 'https://notebooklm.google.com/notebook/abc' } })
    fireEvent.click(screen.getByTestId('open-notebooklm')); expect(open).toHaveBeenCalledWith('https://notebooklm.google.com/notebook/abc')
    fireEvent.click(screen.getByText('Chat prompts')); expect(screen.getAllByTestId('chat-prompt').length).toBeGreaterThan(10); expect(screen.getAllByTestId('chat-prompt')[0]!.textContent).toContain('AI agents')
  })
})
