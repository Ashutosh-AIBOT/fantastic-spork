export interface BoardRow { name: string; url: string; kind: string; ref: string; use: string }
export interface BoardWorkspace { key: string; title: string; about: string; sites: BoardRow[] }
export const JOB_WORKSPACES: BoardWorkspace[]
