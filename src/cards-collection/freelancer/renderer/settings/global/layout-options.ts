// Options of the base layout picker in Global Settings.
export const LAYOUT_OPTIONS: ReadonlyArray<{ value: 'none' | 'standard' | 'extended' | 'full' | 'focus'; label: string }> = [
  { value: 'none', label: "Option 0: Minimal (Dashboard + Agent only, no preset websites; a card's own Slack/Teams/WhatsApp tabs still show)" },
  { value: 'standard', label: 'Option 1: Standard (Dashboard + Agent + Slack, Teams, WhatsApp tabs)' },
  { value: 'extended', label: 'Option 2 (Default): Extended (Standard + Claude, ChatGPT, AgentWork)' },
  { value: 'full', label: 'Option 3: All-in-One (Standard + AgentWork + 6 top tools)' },
  { value: 'focus', label: 'Option 4: AI Focus (Claude, ChatGPT, Perplexity, AgentWork, Notion; no chat apps)' },
]
