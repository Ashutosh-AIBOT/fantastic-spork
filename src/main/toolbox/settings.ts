import type { ToolKey } from '../../shared/toolbox'
export type { ToolKey }
export const TOOL_KEYS: readonly ToolKey[] = ['findApi', 'findMcp', 'connector', 'web', 'deep', 'agents']
/** Per-card switches: a card may turn a tool on or off for itself (the global master switch still wins when it is off). */
export type CardSwitches = Partial<Record<ToolKey, boolean>>
export interface ToolboxSettings { enabled: boolean; tools: { findApi: boolean; findMcp: boolean; connector: boolean }; cards?: Record<string, CardSwitches> }
/** Does this tool run for this agent? The master switch off means no; else the card's own switch, else the global default (web search and deep research default on). */
export function toolOn(s: ToolboxSettings, key: ToolKey, cardKey?: string): boolean {
  if (!s.enabled) return false
  const own = cardKey ? s.cards?.[cardKey]?.[key] : undefined
  if (typeof own === 'boolean') return own
  return key === 'agents' ? false : key === 'web' || key === 'deep' ? true : s.tools[key]
}
export interface SettingsIo { read: () => string | null; write: (text: string) => void }
export const DEFAULTS: ToolboxSettings = { enabled: true, tools: { findApi: true, findMcp: true, connector: false } }

/** The Toolbox switches, kept as one small file; a missing or damaged file gives the defaults (the connector stays off until the person turns it on). */
export function readSettings(io: SettingsIo): ToolboxSettings {
  try {
    const v = JSON.parse(io.read() ?? 'null') as Partial<ToolboxSettings> | null
    return { enabled: typeof v?.enabled === 'boolean' ? v.enabled : DEFAULTS.enabled, tools: { findApi: v?.tools?.findApi !== false, findMcp: v?.tools?.findMcp !== false, connector: v?.tools?.connector === true }, cards: cleanCards(v?.cards) }
  } catch { return { ...DEFAULTS, tools: { ...DEFAULTS.tools } } }
}
function cleanCards(v: unknown): Record<string, CardSwitches> {
  const out: Record<string, CardSwitches> = {}
  if (v && typeof v === 'object') for (const [k, sw] of Object.entries(v as Record<string, unknown>).slice(0, 2000)) { const c: CardSwitches = {}; for (const t of TOOL_KEYS) { const b = (sw as Record<string, unknown> | null)?.[t]; if (typeof b === 'boolean') c[t] = b }; if (Object.keys(c).length) out[k.slice(0, 200)] = c }
  return out
}
export function writeSettings(io: SettingsIo, s: ToolboxSettings): ToolboxSettings {
  const clean: ToolboxSettings = { enabled: s.enabled === true, tools: { findApi: s.tools?.findApi === true, findMcp: s.tools?.findMcp === true, connector: s.tools?.connector === true }, cards: cleanCards(s.cards) }
  io.write(JSON.stringify(clean, null, 2)); return clean
}
