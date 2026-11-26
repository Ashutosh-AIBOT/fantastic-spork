import type { PkgManager } from '../../src/shared/laptop-host'

export type ToolPlatform = 'linux' | 'darwin' | 'win32'
export type ToolTier = 'core' | 'recommended' | 'optional'
export type InstallSource = PkgManager | 'venv' | 'manual'

/** One tool the card can use, on which systems, and how to get it. Nothing is installed without the person. */
export interface ToolDef {
  id: string
  name: string
  purpose: string
  /** Threat-category ids (core/taxonomy) this tool helps with; [] for health tools. */
  categories: string[]
  platforms: ToolPlatform[]
  /** Program to look for on PATH (null = built into the app or a data pack). */
  bin: string | null
  /** Windows file name when it differs (e.g. `MpCmdRun.exe`). */
  winBin?: string
  /** macOS app bundle to look for in /Applications when the tool has no command (e.g. `KnockKnock.app`). */
  app?: string
  /** Package names per source; `manual` is a URL or instruction. */
  install: Partial<Record<InstallSource, string>>
  tier: ToolTier
  /** false, or what leaves the laptop and to whom. */
  sendsData: false | string
  licence: string
  homepage: string
}

/** Shorthand used by the data files. */
export const tool = (id: string, name: string, purpose: string, rest: Omit<ToolDef, 'id' | 'name' | 'purpose'>): ToolDef => ({ id, name, purpose, ...rest })
export const ALL: ToolPlatform[] = ['linux', 'darwin', 'win32']
export const UNIX: ToolPlatform[] = ['linux', 'darwin']
