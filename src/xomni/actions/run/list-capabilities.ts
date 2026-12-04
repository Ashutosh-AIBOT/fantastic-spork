import { formatChannelPermissionsContext } from '../agent-channel-resolver'
import { wrapCardReply } from './reply'
import type { ActionRunner } from './types'

export const listCapabilities: ActionRunner = async (action, ctx) =>
  wrapCardReply({
    handled: true, action, ok: true, cardType: 'capabilities',
    replyMarkdown: [
      `🤖 **Cosmic Autonomous Agent Superpowers**`, '',
      `I can execute real workspace actions directly from this chat:`,
      `- **🚀 Post to Slack**: Send messages or announcements to any authorized channel (e.g. \`send message to #agentworkprojecttesting hello team\`, or to multiple people: \`#ankita and #utkarsh send simple 'hiii'\`).`,
      `- **📖 Read Channels**: Fetch recent messages from any channel (e.g. \`what are the last 3 messages in #newtestinggroup\`).`,
      `- **🕷️ Trigger Scrape**: Ingest fresh messages on demand (e.g. \`scrape now\` or \`trigger scraping\`).`,
      `- **⏱️ Manage Schedules**: Configure automated polling frequency (e.g. \`schedule every 20s\` or \`schedule every 15m\`).`,
      `- **🤖 Delegate & Code (Freelancer)**: Assign tasks to Hermes/OpenClaw/Antigravity/Claude (\`assign this task to hermes\`) or launch VS Code & goals (\`start completing your goal\`).`,
      '', `**Current Channel Access:**`, formatChannelPermissionsContext(ctx.project)
    ].join('\n')
  })
