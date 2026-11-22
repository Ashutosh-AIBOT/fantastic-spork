export interface BoardRow { name: string; url: string; kind: string; ref: string; use: string }
export interface BoardCard { section: string; sites: BoardRow[] }
export interface BoardProfile { name: string; role: string; cards: BoardCard[] }
export interface BoardWorkspace { key: string; title: string; about: string; sites: BoardRow[]; profiles?: BoardProfile[] }
export const JOB_WORKSPACES: BoardWorkspace[]
export const LEVELS: Array<[string, string]>
export function evenSplit<T>(list: T[], target?: number): T[][]
