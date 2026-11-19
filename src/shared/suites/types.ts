/**
 * Site suite manifest: everything the core needs to know about a website suite. A suite is
 * independent: it lives in its own folder and the core only ever reads this manifest.
 *
 * MINIMUM a suite must declare: id, name, icon, urlPatterns (at least one). Everything else is optional.
 */
export type SuiteCapability =
  | 'control-panel' // opens a control page for the site (channels, settings, status)
  | 'agent-control' // the project agent can act on the site
  | 'split-view' // the site can share the card with the agent chat
  | 'channels' // the site has channels/chats the app can read or write
  | 'schedule' // supports scheduled sync
  | 'commands' // answers parent-chat commands

export const SUITE_CAPABILITIES: readonly SuiteCapability[] = [
  'control-panel',
  'agent-control',
  'split-view',
  'channels',
  'schedule',
  'commands'
]

export interface SuiteUrlPattern {
  /** Lower-case host: `app.slack.com` (exact) or `*.slack.com` (any subdomain). No scheme, port or path. */
  host: string
  /** Optional path prefix such as `/client`. */
  pathPrefix?: string
}

export interface SuiteCommand {
  /** Parent-chat command name, e.g. `security` for `@agentwork /security`. */
  name: string
  description: string
}

/** An extra page a suite offers in the right rail, next to its control (for example the Jobs page). */
export interface SuiteView { id: string; label: string; icon: string; hint?: string }

export interface SiteSuiteManifest {
  /** Unique, lower-case, e.g. `slack`. */
  id: string
  /** The suite folder group it belongs to (the Add Power page lists it there). Default `full-control`. */
  group?: import('../collections').SuiteGroup
  name: string
  /** Short form of the name for tight places (`Teams` for `Microsoft Teams`). Default: name. */
  shortName?: string
  /** One emoji or short symbol. */
  icon: string
  /** Brand/accent colour as `#rrggbb`. Default: a neutral grey. */
  accent?: string
  urlPatterns: SuiteUrlPattern[]
  description?: string
  capabilities?: SuiteCapability[]
  commands?: SuiteCommand[]
  /** The control panel and its pages open nearly full-window. */
  wide?: boolean
  /** Extra pages shown in the right rail before the control button. */
  views?: SuiteView[]
  /** Existing backend platform adapter this suite uses, when it has one (slack | teams | whatsapp). */
  platformId?: string
  /** Where the web session is kept: per profile (shared by its cards) or per card. Default `profile`. */
  sessionScope?: 'profile' | 'card'
  /** Page the embedded view opens first. Read through `platformCaps`. */
  homeUrl?: string
  /** Embed background `#rrggbb` while the page loads. Default: dark neutral. */
  background?: string
  /** The suite has a list of workspaces/orgs to pick from. Default false. */
  hasWorkspaces?: boolean
  /** Workspaces and channels can be listed through the suite's API (not only scraped). Default false. */
  workspaceApi?: boolean
  /** How the user signs in. `google-sso` signs in beside a Google profile; `microsoft` and `qr` sign in inside the embed. */
  loginKind?: SuiteLoginKind
}

export type SuiteLoginKind = 'google-sso' | 'microsoft' | 'qr'
export const SUITE_LOGIN_KINDS: readonly SuiteLoginKind[] = ['google-sso', 'microsoft', 'qr']
