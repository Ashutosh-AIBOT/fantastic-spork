export type ToolKey = 'findApi' | 'findMcp' | 'connector' | 'web' | 'deep'
/** What a card's Toolbox dropdown shows: every tool, whether it is on for this agent (`inherited` = no own choice yet), and how many entries each list holds. */
export interface ToolboxView { enabled: boolean; apis: number; mcps: number; tools: Array<{ key: ToolKey; on: boolean; inherited: boolean }> }
