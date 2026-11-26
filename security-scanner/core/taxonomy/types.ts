export type CategoryPlatform = 'linux' | 'darwin' | 'win32'
export type CategoryScanMode = 'mini' | 'targeted' | 'full'

export interface MalwareCategory {
  id: string
  num: number
  title: string
  description?: string
  threatLevel: 'Critical' | 'High' | 'Medium-High'
  threatTypes: readonly string[]
  platforms: readonly CategoryPlatform[]
  tools: readonly string[]
  modes: readonly CategoryScanMode[]
  agentEscalationTool: string
  aliases: readonly string[]
}
