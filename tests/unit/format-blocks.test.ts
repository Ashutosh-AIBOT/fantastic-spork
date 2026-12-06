import { describe, expect, it } from 'vitest'
import { splitAnswerBlocks } from '../../src/renderer/src/lib/chats/format-blocks'

describe('splitAnswerBlocks', () => {
  it('keeps plain paragraphs as a single lines block', () => {
    const blocks = splitAnswerBlocks('Hello there.\nSecond line.')
    expect(blocks).toEqual([{ kind: 'lines', lines: ['Hello there.', 'Second line.'] }])
  })

  it('parses a GFM pipe table with header + separator + rows', () => {
    const text = 'Here:\n| Routine | Last run | Result |\n|---|---|---|\n| Backup | Today | OK |\n| Sync | Yesterday | Failed |\nDone.'
    const blocks = splitAnswerBlocks(text)
    expect(blocks[0]).toEqual({ kind: 'lines', lines: ['Here:'] })
    expect(blocks[1]).toEqual({
      kind: 'table',
      header: ['Routine', 'Last run', 'Result'],
      rows: [
        ['Backup', 'Today', 'OK'],
        ['Sync', 'Yesterday', 'Failed']
      ]
    })
    expect(blocks[2]).toEqual({ kind: 'lines', lines: ['Done.'] })
  })

  it('parses a fenced code block, preserving its language and raw contents', () => {
    const text = 'Before\n```ts\nconst x = 1\n```\nAfter'
    const blocks = splitAnswerBlocks(text)
    expect(blocks).toEqual([
      { kind: 'lines', lines: ['Before'] },
      { kind: 'code', lang: 'ts', code: 'const x = 1' },
      { kind: 'lines', lines: ['After'] }
    ])
  })

  it('parses a labelled section (e.g. "💭 Reasoning:") and collects its body until the next block or section', () => {
    const text = '💭 Reasoning:\nFirst I checked X.\nThen Y.\n\nBrowser search:\nqueried the web for Z.'
    const blocks = splitAnswerBlocks(text)
    expect(blocks[0]).toEqual({
      kind: 'section',
      label: '💭 Reasoning:',
      bodyLines: ['First I checked X.', 'Then Y.', ''],
      category: 'think'
    })
    expect(blocks[1]).toEqual({
      kind: 'section',
      label: 'Browser search:',
      bodyLines: ['queried the web for Z.'],
      category: 'search'
    })
  })

  it('does not treat an ordinary sentence ending in a colon as a section label', () => {
    const blocks = splitAnswerBlocks('Note the following things that matter a lot here today:\nmore text')
    expect(blocks).toEqual([{ kind: 'lines', lines: ['Note the following things that matter a lot here today:', 'more text'] }])
  })

  it('stops a section body when a table starts, so the table still renders as a table', () => {
    const text = 'Reasoning:\nchecking data\n| A | B |\n|---|---|\n| 1 | 2 |'
    const blocks = splitAnswerBlocks(text)
    expect(blocks[0]).toEqual({ kind: 'section', label: 'Reasoning:', bodyLines: ['checking data'], category: 'think' })
    expect(blocks[1]).toEqual({ kind: 'table', header: ['A', 'B'], rows: [['1', '2']] })
  })
})
