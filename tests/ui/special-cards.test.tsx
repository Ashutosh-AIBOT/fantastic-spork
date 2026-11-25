// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useSpecialCardUi } from '../../src/renderer/src/lib/special-card-ui'
import { WORKSPACE_BASE_ROWS, WorkspaceCardContent, WorkspaceCardRows } from '../../src/renderer/src/components/workspace-card'
import { IDENTITY_BASE_ROWS, IdentityCardContent, IdentityCardRows } from '../../src/renderer/src/components/identity-card'
import { PLANET_ROWS, PlanetCardContent, PlanetCardRows } from '../../src/renderer/src/components/planet-card'
import { PLACE_META, PlaceCardContent, PlaceCardRows } from '../../src/renderer/src/components/place-card'
import { COSMOS_ROWS, COSMOS_LEVEL_META, rowsForCosmosLevel, CosmosCardContent, CosmosCardRows } from '../../src/renderer/src/components/cosmos-card'
import { ProfileCardRows } from '../../src/renderer/src/components/profile-card'
import { CardXomniView } from '../../src/renderer/src/components/cards/CardShell'
import { LiveAgentTabView } from '../../src/renderer/src/components/cards/LiveAgentTabView'
import { isCardEmbedTab } from '../../src/renderer/src/app/use-app-layout'
import { layoutItemsFor } from '../../src/shared/base-app-presets'

describe('Workspace, Identity, Planet, Place & Cosmos Cards', () => {
  afterEach(cleanup)
  it('manages special card state transitions cleanly', () => {
    useSpecialCardUi.getState().closeSpecialCard()
    expect(useSpecialCardUi.getState().activeKind).toBeNull()

    useSpecialCardUi.getState().openWorkspaceCard('xomni')
    expect(useSpecialCardUi.getState().activeKind).toBe('workspace')

    useSpecialCardUi.getState().openIdentityCard('workspaces')
    expect(useSpecialCardUi.getState().activeKind).toBe('identity')

    useSpecialCardUi.getState().openPlanetCard('about')
    expect(useSpecialCardUi.getState().activeKind).toBe('planet')

    useSpecialCardUi.getState().openPlaceCard('plans63', 'overview')
    expect(useSpecialCardUi.getState().activeKind).toBe('place')
    expect(useSpecialCardUi.getState().placeId).toBe('plans63')

    for (const lvl of ['void', 'void_instance', 'galaxy', 'arm', 'system'] as const) {
      useSpecialCardUi.getState().openCosmosCard(lvl, 'overview')
      expect(useSpecialCardUi.getState().activeKind).toBe('cosmos')
      expect(useSpecialCardUi.getState().cosmosLevel).toBe(lvl)
    }

    useSpecialCardUi.getState().closeSpecialCard()
    expect(useSpecialCardUi.getState().activeKind).toBeNull()
  })

  it('defines dedicated rows for Workspace, Identity, Planet, all 7 Places, and Cosmos levels', () => {
    expect(WORKSPACE_BASE_ROWS.map((r) => r.id)).toEqual(['overview', 'xomni'])
    expect(IDENTITY_BASE_ROWS.map((r) => r.id)).toEqual(['overview', 'home', 'workspaces', 'companies', 'xomni'])
    expect(PLANET_ROWS.map((r) => r.id)).toEqual(['dashboard', 'growth', 'about', 'xomni', 'identities'])
    expect(PLACE_META.map((p) => p.id)).toEqual(['people', 'system', 'xomni', 'business', 'voidplans', 'starbusiness', 'plans63'])
    expect(COSMOS_ROWS.map((r) => r.id)).toEqual(['overview', 'details', 'xomni'])
    expect(rowsForCosmosLevel('void').map((r) => `${r.group}:${r.id}`)).toEqual(['The Void:overview', 'Info:about', 'Info:details', 'Void AI:xomni'])
    expect(rowsForCosmosLevel('void_instance').map((r) => `${r.group}:${r.id}`)).toEqual(['Void 01:overview', 'Info:about', 'Info:health', 'Void 01 AI:xomni'])
    expect(rowsForCosmosLevel('galaxy', 'Milky Way').map((r) => `${r.group}:${r.id}:${r.title}`)).toEqual([
      'Galaxy:overview:Overview',
      'Info:about:Milky Way · About',
      'Info:health:Milky Way Health',
      'Galaxy AI:xomni:Milky Way Xomni'
    ])
    expect(rowsForCosmosLevel('arm', 'Orion Spur (Orion Arm)').map((r) => `${r.group}:${r.id}:${r.title}`)).toEqual([
      'Spiral Arm:overview:Overview',
      'Info:about:Orion Spur (Orion Arm) · About',
      'Info:health:Orion Spur (Orion Arm) Health',
      'Spiral Arm AI:xomni:Orion Spur (Orion Arm) Xomni'
    ])
    expect(rowsForCosmosLevel('system', 'Solar System').map((r) => `${r.group}:${r.id}:${r.title}`)).toEqual([
      'Star System:overview:Overview',
      'Info:about:Solar System · About',
      'Info:health:Solar System Health',
      'Star System AI:xomni:Solar System Xomni'
    ])
    expect(Object.keys(COSMOS_LEVEL_META)).toEqual(['void', 'void_instance', 'galaxy', 'arm', 'system'])
  })

  it('exports separated Rows, Content, and shared CardXomniView from public barrels', () => {
    for (const comp of [
      WorkspaceCardRows,
      WorkspaceCardContent,
      IdentityCardRows,
      IdentityCardContent,
      PlanetCardRows,
      PlanetCardContent,
      PlaceCardRows,
      PlaceCardContent,
      CosmosCardRows,
      CosmosCardContent,
      CardXomniView
    ]) {
      expect(typeof comp).toBe('function')
    }
  })

  it('renders START (Dashboard, About), full SMART AI (Xomni, Hermes, Paperclip, OpenClaw), and Our Scope in every L1-L10 card sidebar', () => {
    for (const Sidebar of [CosmosCardRows, PlanetCardRows, PlaceCardRows, IdentityCardRows, WorkspaceCardRows, ProfileCardRows]) {
      const { unmount } = render(<Sidebar />)
      expect(screen.getByTestId('level-group-start')).toBeTruthy()
      expect(screen.getByTestId('level-group-smart-ai')).toBeTruthy()
      expect(screen.getByTestId('level-group-our-scope')).toBeTruthy()
      expect(screen.getByTestId('smart-ai-row-xomni')).toBeTruthy()
      expect(screen.getByTestId('smart-ai-row-hermes')).toBeTruthy()
      expect(screen.getByTestId('smart-ai-row-paperclip')).toBeTruthy()
      expect(screen.getByTestId('smart-ai-row-openclaw')).toBeTruthy()
      unmount()
    }
  })

  it('renders Our Scope (Void 01, Void 02, Void 03) in L1 The Void sidebar and 3-column CardXomniView with scoped MCP', () => {
    useSpecialCardUi.getState().openCosmosCard('void', 'overview')
    render(<CosmosCardRows />)
    expect(screen.getByTestId('level-group-our-scope').textContent).toContain('Our Scope')
    expect(screen.getByTestId('cosmos-child-v1')).toBeTruthy()
    expect(screen.getByTestId('cosmos-child-v2')).toBeTruthy()
    expect(screen.getByTestId('cosmos-child-v3')).toBeTruthy()

    fireEvent.click(screen.getByTestId('cosmos-child-v1'))
    expect(useSpecialCardUi.getState().activeTab).toBe('void-page:v1')

    render(
      <CardXomniView
        testId="cosmos-xomni-void"
        level="L1"
        id="l1:void"
        title="Void AI"
        hint="Ask about The Void"
        suggestions={[]}
        initialEngine="openclaw"
      />
    )
    expect(screen.getByTestId('card-xomni-left')).toBeTruthy()
    expect(screen.getByTestId('new-chat')).toBeTruthy()
    expect(screen.getByTestId('card-xomni-right')).toBeTruthy()
    expect(screen.getByTestId('scoped-mcp-badge').textContent).toContain('L1')
  })

  it('renders real live Hermes/Paperclip/OpenClaw webview tabs in L1-L10 and includes them in L12 Project Card layouts', () => {
    for (const [agent, url] of [
      ['hermes', 'http://127.0.0.1:9119/'],
      ['paperclip', 'http://127.0.0.1:3100/'],
      ['openclaw', 'http://127.0.0.1:18789/']
    ] as const) {
      const { unmount } = render(<LiveAgentTabView agent={agent} cardId="l1:void" entityName="The Void" />)
      expect(screen.getByTestId(`live-agent-tab-${agent}`).textContent).toContain(url)
      unmount()
    }
    const projectTabs = layoutItemsFor('standard', 'freelance').map((i) => i.id)
    expect(projectTabs).toContain('hermes')
    expect(projectTabs).toContain('paperclip')
    expect(projectTabs).toContain('openclaw')
  })

  it('distinguishes native embed tabs from React pages and unmounts live agent tabs when switching to About', () => {
    for (const tab of ['slack', 'teams', 'whatsapp', 'c:preset:openclaw', 'c:preset:hermes', 'c:preset:paperclip', 'c:link:custom-1']) {
      expect(isCardEmbedTab(tab)).toBe(true)
    }
    for (const page of [null, undefined, 'dashboard', 'xomni', 'about', 'overview', 'c:page:about', 'c:page:targets', 'smart:overview']) {
      expect(isCardEmbedTab(page)).toBe(false)
    }

    const { rerender } = render(<CosmosCardContent overrideLevel="void" overrideTab="openclaw" />)
    expect(screen.getByTestId('live-agent-tab-openclaw')).toBeTruthy()
    rerender(<CosmosCardContent overrideLevel="void" overrideTab="about" />)
    expect(screen.queryByTestId('live-agent-tab-openclaw')).toBeNull()
    expect(screen.getByTestId('cosmos-card-void')).toBeTruthy()
  })
})
