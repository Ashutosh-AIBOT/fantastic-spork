export type ToolKey = 'findApi' | 'findMcp' | 'connector' | 'web' | 'deep'
/** What a card's Toolbox dropdown shows: every tool, whether it is on for this agent (`inherited` = no own choice yet), and how many entries each list holds. */
export interface ToolboxView { enabled: boolean; apis: number; mcps: number; tools: Array<{ key: ToolKey; on: boolean; inherited: boolean }> }

export interface ToolboxEntry { id: string; name: string; description: string; category: string; link: string; score: number; auth?: string; https?: boolean; cors?: string; languages?: string[]; scope?: string[]; os?: string[]; official?: boolean }
export interface ToolboxSearchResult { indexedAt: number; results: ToolboxEntry[] }
export interface ConnectorsView { installed: boolean; tokenSaved: boolean; actions: Array<{ provider: string; operation: string; read: boolean }> }
