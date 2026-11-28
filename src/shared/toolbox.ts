export type ToolKey = 'findApi' | 'findMcp' | 'connector' | 'web' | 'deep' | 'agents'
/** What a card's Toolbox dropdown shows: every tool, whether it is on for this agent (`inherited` = no own choice yet), and how many entries each list holds. */
export interface ToolboxView { enabled: boolean; apis: number; mcps: number; connectors: number; tools: Array<{ key: ToolKey; on: boolean; inherited: boolean }> }

export interface ToolboxEntry { id: string; name: string; description: string; category: string; link: string; score: number; auth?: string | string[]; https?: boolean; cors?: string; languages?: string[]; actions?: number; reads?: number; scope?: string[]; os?: string[]; official?: boolean }
export interface ToolboxSearchResult { indexedAt: number; total: number; categories: Array<{ name: string; count: number }>; results: ToolboxEntry[] }
export interface GatewayView { image: boolean; running: boolean }
export interface ConnectorsView { gateway?: GatewayView; /** The built-in GitHub connector is ready to run (token needed). */ installed: boolean; tokenSaved: boolean; actions: Array<{ provider: string; operation: string; read: boolean }> }

export type RepoName = 'open-connector' | 'public-apis' | 'awesome-mcp-servers'
export interface SourceView { name: RepoName; sha: string; checkedAt: number; status: 'checked' | 'in-use' | 'refused'; inUseSha?: string; risk: 'low' | 'medium' | 'high'; summary: string; needsLicenseConfirm: boolean; ok: boolean; items: Array<{ id: string; status: 'pass' | 'fail' | 'warn'; detail: string }> }
export interface SourceAction { action: 'list' | 'check' | 'approve' | 'rollback'; name?: RepoName; confirmLicense?: boolean }
