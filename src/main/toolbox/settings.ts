export interface ToolboxSettings { enabled: boolean; tools: { findApi: boolean; findMcp: boolean; connector: boolean } }
export interface SettingsIo { read: () => string | null; write: (text: string) => void }
export const DEFAULTS: ToolboxSettings = { enabled: true, tools: { findApi: true, findMcp: true, connector: false } }

/** The Toolbox switches, kept as one small file; a missing or damaged file gives the defaults (the connector stays off until the person turns it on). */
export function readSettings(io: SettingsIo): ToolboxSettings {
  try {
    const v = JSON.parse(io.read() ?? 'null') as Partial<ToolboxSettings> | null
    return { enabled: typeof v?.enabled === 'boolean' ? v.enabled : DEFAULTS.enabled, tools: { findApi: v?.tools?.findApi !== false, findMcp: v?.tools?.findMcp !== false, connector: v?.tools?.connector === true } }
  } catch { return { ...DEFAULTS, tools: { ...DEFAULTS.tools } } }
}
export function writeSettings(io: SettingsIo, s: ToolboxSettings): ToolboxSettings {
  const clean: ToolboxSettings = { enabled: s.enabled === true, tools: { findApi: s.tools?.findApi === true, findMcp: s.tools?.findMcp === true, connector: s.tools?.connector === true } }
  io.write(JSON.stringify(clean, null, 2)); return clean
}
