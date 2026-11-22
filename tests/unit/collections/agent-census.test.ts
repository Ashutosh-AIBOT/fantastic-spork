import { describe, expect, it } from 'vitest'
import { census, type CensusWorkspace } from '../../../src/main/collections/agent-census'

const card = (id: string, sites = 10) => ({ id, sites })
const model = (): CensusWorkspace[] => [
  { id: 'w1', name: 'India', world: 'Country News', profiles: [{ id: 'p1', name: 'Crime and safety', cards: [card('a'), card('b')] }, { id: 'p2', name: 'Economy and wealth', cards: [card('c'), card('d'), card('e')] }] },
  { id: 'w2', name: 'Japan', world: 'Country News', profiles: [{ id: 'p3', name: 'Crime and safety', cards: [card('f')] }] },
  { id: 'w3', name: 'Top Business', world: 'Events', profiles: [{ id: 'p4', name: 'Founders', cards: [card('g', 5), card('h', 7)] }] }
]

describe('the counting tool', () => {
  it('one number when one thing is asked: only that count, worked out from the model', () => {
    expect(census('how many cards?', model())?.text).toBe('**8 cards**.'); expect(census('how many workspaces do you control', model())?.text).toBe('**3 workspaces**.'); expect(census('how many websites', model())?.text).toBe('**72 websites**.')
    expect(census('hii how are you total workspace in their whole earth have', model())?.text).toBe('**3 workspaces**.')
  })
  it('several things asked: just those, as a short list', () => {
    expect(census('how many workspaces, profiles and cards', model())?.text).toBe('- **3 workspaces**\n- **4 profiles**\n- **8 cards**')
  })
  it('counts change with the model: a card created now is in the next count, nothing is stored', () => {
    const m = model(); expect(census('how many cards', m)?.text).toBe('**8 cards**.'); m[1]!.profiles[0]!.cards.push(card('new')); expect(census('how many cards', m)?.text).toBe('**9 cards**.')
    m.push({ id: 'w4', name: 'Brazil', world: 'Country News', profiles: [] }); expect(census('how many workspaces', m)?.text).toBe('**4 workspaces**.')
  })
  it('one workspace, one profile or one world by name', () => {
    expect(census('how many cards in India', model())?.text).toBe('**5 cards** in India.'); expect(census('how many profiles are in Japan', model())?.text).toBe('**1 profile** in Japan.')
    expect(census('how many workspaces and cards in Country News', model())?.text).toBe('- **2 workspaces**\n- **6 cards**\n\nCountry News')
  })
  it('each one by one: in which workspace how many profiles and cards, biggest first, with the total', () => {
    expect(census('how many profiles and cards are in each workspace', model())?.text).toBe('- **India** — 2 profiles · 5 cards\n- **Top Business** — 1 profile · 2 cards\n- **Japan** — 1 profile · 1 card\n\n**Total** — 4 profiles · 8 cards')
    expect(census('how many cards per world', model())?.text).toBe('- **Country News** — 2 workspaces · 6 cards\n- **Events** — 1 workspace · 2 cards\n\n**Total** — 3 workspaces · 8 cards')
    expect(census('how many cards in each profile of India', model())?.text).toBe('- **Economy and wealth** — 3 cards\n- **Crime and safety** — 2 cards\n\n**Total in India** — 5 cards')
    expect(census('list the workspaces', model())?.text).toContain('- **India** — 2 profiles · 5 cards')
  })
  it('anything that is not a plain count is not its question', () => {
    expect(census('what crime news is there in India', model())).toBeNull(); expect(census('how many cards have crime news', model())).toBeNull(); expect(census('summarise every card', model())).toBeNull(); expect(census('how are you', model())).toBeNull()
  })
  it('the types (worlds) of workspaces, however it is typed: glued words and a typo are forgiven', () => {
    const want = '- **Country News** — 2 workspaces\n- **Events** — 1 workspace\n\n**Total** — 3 workspaces'
    expect(census('tell me what arethe type of workspaceyou have curently', model())?.text).toBe(want); expect(census('what kinds of workspaces do you have', model())?.text).toBe(want)
  })
  it('what workspaces you have: one by one when few, grouped by type when there are too many to list', () => {
    expect(census('what workspaces do you have', model())?.text).toContain('- **India** — 2 profiles · 5 cards')
    const big: CensusWorkspace[] = Array.from({ length: 45 }, (_, i) => ({ id: `w${i}`, name: `Place ${i}`, world: i < 30 ? 'Country News' : 'Trending', profiles: [{ id: `p${i}`, name: 'P', cards: [card(`c${i}`)] }] }))
    const t = census('what workspaces do you have', big)!.text; expect(t).toContain('- **Country News** — 30 workspaces'); expect(t).toContain('grouped by type'); expect(census('what workspaces are in Trending', big)?.text).toContain('Place 44')
  })
  it('a topic left in the question keeps it from being a plain count (a typo of a filler word does not)', () => {
    expect(census('how many cards have crime news', model())).toBeNull(); expect(census('how many cards curently', model())?.text).toBe('**8 cards**.')
  })
  it('tell me the names: the workspaces (or the profiles) one by one', () => {
    expect(census('tell me workspace names ?', model())?.text).toContain('- **India** — 2 profiles · 5 cards'); expect(census('tell me profile names in India', model())?.text).toContain('- **Economy and wealth** — 3 cards')
  })
})
