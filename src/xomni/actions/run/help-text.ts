/** The static sections of the smart-dispatch cheatsheet. */
export const HELP_SECTIONS: string[] = [
  '#### 1. Interactive Mentions in Composer',
  '- Type `@` — Opens floating popover of connected platform accounts (`@slack`, `@whatsapp`, `@teams`).',
  '- Type `#` — Opens floating popover of monitored channels and direct contacts (`#agentworkprojecttesting`, `#Ashutosh`).',
  '- Type `/` — Opens slash command menu (`/send`, `/ai-ans`, `/help`, `/help-slack`, `/help-whatsapp`, `/help-teams`, `/scrape`, `/status`, `/clear`).',
  '',
  '#### 2. Slash Commands & Verbatim Dispatch',
  '- `/send @account #channel : <message>` — Dispatches exact verbatim message following the colon (`:`) via Direct API (~150ms).',
  '- `/ai-ans @account #channel [persona] : <instruction>` — AI drafts and posts a context-grounded response using channel history (RAG).',
  '- `/help`, `/help-slack`, `/help-whatsapp`, `/help-teams` — Surface interactive cheatsheets.',
  '- `/scrape` — Triggers immediate background delta sync.',
  '- `/status` — Checks active session status and token health.',
  '- `/clear` — Clears conversation session.',
  '',
  '#### 3. 6 AI Response Personas (Available for Auto-Reply & `/ai-ans`)',
  '- `👔 Professional (Default)`: Crisp, formal enterprise tone.',
  '- `😊 Friendly & Warm`: Approachable, polite, enthusiastic, conversational.',
  '- `⚡ Direct & Concise`: Minimalist, bullet-pointed, zero fluff.',
  '- `🤝 Empathetic ("Good Person")`: Caring, patient, client-advocate tone.',
  '- `🛠️ Technical & Detailed`: Deep architecture, specifications, technical context.',
  '- `📊 Executive Summary`: High-level updates on deliverables, decisions, and blockers.',
  '',
  '#### 4. 6-Tier Auto-Reply Policies (Configured in bar above composer)',
  '- `🛑 No Auto-Reply`: Agent listens and syncs; never responds automatically.',
  '- `⚡ Reply to All`: Automatically replies to every incoming contact message.',
  '- `🧠 Smart Needs-Reply`: Only replies when an incoming message asks a question or requires action.',
  '- `📋 Task & Project Only`: Only replies if the message concerns deliverables, tasks, or blockers.',
  '- `👤 Mention & DM Only`: Only replies in 1-on-1 direct messages or when explicitly tagged.',
  '- `📝 Draft Approval Mode`: Generates a suggested response draft card in chat for user confirmation.',
  ''
]

const TITLES: Record<string, string> = {
  slack: '### 🚀 Cosmic Slack Smart Dispatch Cheatsheet',
  whatsapp: '### 📱 Cosmic WhatsApp Web Smart Dispatch Cheatsheet',
  teams: '### 👥 Cosmic Microsoft Teams Smart Dispatch Cheatsheet'
}

export const helpTitle = (platform?: string): string =>
  (platform && TITLES[platform]) || '### 🚀 Cosmic Smart Dispatch & Automation Cheatsheet'
