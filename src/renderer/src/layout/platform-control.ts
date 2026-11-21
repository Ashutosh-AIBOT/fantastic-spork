import { JOB_PORTAL_ITEMS, getBaseLayoutItems, type BaseAppLayoutKey } from '../../../shared/base-app-presets'
import type { DashboardProject, ProjectSource } from '../../../shared/dashboard-contract'
import { suiteRegistry, type SiteSuiteManifest, type SuiteRegistry } from '../../../shared/suites'
import type { AppId } from '../../../shared/types'

export type ControlPlatform = AppId

const LABELS: Record<ControlPlatform, string> = {
  slack: 'Slack Control',
  teams: 'Teams Control',
  whatsapp: 'WhatsApp Control'
}

/** Which platform a card tab id belongs to (`c:` prefixed ids are the sidebar/workspace-nav ids). */
export function platformOfTab(tab: string | null | undefined): ControlPlatform | null {
  if (tab === 'slack') return 'slack'
  if (tab === 'teams' || tab === 'c:teams') return 'teams'
  if (tab === 'whatsapp' || tab === 'c:whatsapp') return 'whatsapp'
  return null
}

/**
 * The right-rail "<Platform> Control" button (channel matrix, engine mode, schedule, logs):
 * shown for a card's Slack/Teams/WhatsApp tab whenever a project is selected.
 */
export function platformControlFor(input: {
  topbarMode: string
  hasProject: boolean
  basicActiveTab: string | null | undefined
}): { platform: ControlPlatform; label: string } | null {
  if (input.topbarMode !== 'card' || !input.hasProject) return null
  const platform = platformOfTab(input.basicActiveTab)
  return platform ? { platform, label: LABELS[platform] } : null
}

/**
 * The control modal needs a project even when the company filter hides the "active" card:
 * use the card the rail is describing (resolved) so the button always opens something.
 */
export function pickControlProject(
  active: DashboardProject | null,
  resolved: DashboardProject | null
): DashboardProject | null {
  return active ?? resolved
}

/**
 * Is the top-bar split button (platform embed + agent chat) usable? In card mode: whenever a card is
 * shown (the one the rail describes, even if the company filter hides the "active" card). In browser
 * mode: only when a secondary split target exists.
 */
export function splitAvailableFor(topbarMode: string, hasCardProject: boolean, hasSplitSecondary: boolean): boolean {
  return topbarMode === 'card' ? hasCardProject : hasSplitSecondary
}

/**
 * The source a Control button should open: the EXACT source it was clicked for (by id), otherwise
 * the first enabled source of the platform. Several call sites used to ignore the id and open the
 * first source of the platform, so write access could be granted on one source and checked on another.
 */
export function resolveControlSource(
  sources: ProjectSource[] | undefined,
  sourceId: string | undefined,
  platform: string
): ProjectSource | null {
  const list = sources ?? []
  const byId = sourceId ? list.find((s) => s.id === sourceId) : undefined
  if (byId) return byId
  return list.find((s) => (s.platform || '').toLowerCase() === platform && s.enabled !== false) ?? null
}

/** Address a card tab points at: a preset link (`c:preset:<id>`) or one of the profile's own links (`c:link:<id>`). */
export function tabAddress(
  tab: string | null | undefined,
  layout: BaseAppLayoutKey | undefined,
  links?: ReadonlyArray<{ id: string; url: string }>
): string | null {
  if (!tab) return null
  if (tab.startsWith('c:preset:')) {
    const id = tab.slice('c:preset:'.length)
    return getBaseLayoutItems(layout).find((i) => i.id === id)?.url ?? JOB_PORTAL_ITEMS.find((i) => i.id === id)?.url ?? null
  }
  if (tab.startsWith('c:link:')) {
    const id = tab.slice('c:link:'.length)
    return links?.find((l) => l.id === id)?.url ?? null
  }
  return null
}

/** The one generic control for every website of a Domain Scrapper card (not in the registry: there is no address to match, the tab says which website). */
export const WEBSITE_CONTROL = { id: 'website-control', name: 'Website Control', icon: '🌐', urlPatterns: [], description: 'Schedule, power, logs and what was scraped for this website', capabilities: ['control-panel'], wide: true } as unknown as SiteSuiteManifest
/** The website id of a Domain Scrapper card's website tab (`c:preset:site:<id>`), or null. */
export const websiteOfTab = (cardType: string | undefined, tab: string | null | undefined): string | null => (cardType === 'domain_scraper' && tab?.startsWith('c:preset:site:') ? tab.slice('c:preset:site:'.length) : null)

export interface SuiteControl {
  /** Set for the generic website control: the website of the tab. */
  siteId?: string
  suite: SiteSuiteManifest
  /** `platform` = the existing Slack/Teams/WhatsApp control modal; `panel` = the suite's own control panel. */
  kind: 'platform' | 'panel'
  platform: string
  label: string
  hint?: string
  views?: SiteSuiteManifest['views']
}

/**
 * The right-rail control for the active tab, for ANY registered suite. Slack/Teams/WhatsApp tabs keep their
 * exact existing control. Any other tab whose address (preset link, own link, or typed address in a browser
 * tab) matches a suite that offers a control panel gets that suite's control, scoped to the selected card.
 */
export function suiteControlFor(input: {
  topbarMode: string
  hasProject: boolean
  basicActiveTab: string | null | undefined
  activeUrl?: string | null
  layout?: BaseAppLayoutKey
  links?: ReadonlyArray<{ id: string; url: string }>
  registry?: SuiteRegistry
  /** The website of the open tab when the card is a Domain Scrapper card and the tab is one of its websites. */
  websiteId?: string | null
}): SuiteControl | null {
  if (!input.hasProject) return null
  if (input.websiteId) return { siteId: input.websiteId, suite: WEBSITE_CONTROL, kind: 'panel', platform: WEBSITE_CONTROL.id, label: WEBSITE_CONTROL.name, hint: WEBSITE_CONTROL.description }
  const registry = input.registry ?? suiteRegistry
  const legacy = platformControlFor(input)
  if (legacy) {
    const suite = registry.get(legacy.platform)
    return suite ? { suite, kind: 'platform', platform: legacy.platform, label: legacy.label } : null
  }
  const address = input.topbarMode === 'card' ? tabAddress(input.basicActiveTab, input.layout, input.links) : input.activeUrl
  const suite = address ? registry.match(address) : null
  if (!suite || suite.platformId || !suite.capabilities?.includes('control-panel')) return null
  return { suite, kind: 'panel', platform: suite.id, label: `${suite.name} Control`, hint: suite.description, views: suite.views }
}
