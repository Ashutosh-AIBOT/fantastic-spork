// Platform list and popular preset links shown on the Add Platform page.
import type { AppId } from '../../../../shared/types'
import { suiteIcon, suiteName } from '../../../../shared/suites'

export interface PlatformEntry {
  id: AppId | 'upwork' | 'discord' | 'google-chat'
  name: string
  icon: string
  status: 'connected' | 'needs-login' | 'soon'
  supported: boolean
  description: string
}

export interface PresetLink {
  name: string
  url: string
  icon: string
  category: 'AI Agents' | 'Productivity & Dev'
}

export const POPULAR_PRESETS: PresetLink[] = [
  { name: 'Claude', url: 'https://claude.ai', icon: '🤖', category: 'AI Agents' },
  { name: 'ChatGPT', url: 'https://chatgpt.com', icon: '✨', category: 'AI Agents' },
  { name: 'Perplexity', url: 'https://perplexity.ai', icon: '🔍', category: 'AI Agents' },
  { name: 'Gemini', url: 'https://gemini.google.com', icon: '💎', category: 'AI Agents' },
  { name: 'GitHub', url: 'https://github.com', icon: '🐙', category: 'Productivity & Dev' },
  { name: 'Notion', url: 'https://notion.so', icon: '📝', category: 'Productivity & Dev' },
  { name: 'Linear', url: 'https://linear.app', icon: '📐', category: 'Productivity & Dev' },
  { name: 'Figma', url: 'https://figma.com', icon: '🎨', category: 'Productivity & Dev' },
  { name: 'Google Drive', url: 'https://drive.google.com', icon: '📁', category: 'Productivity & Dev' }
]

/** A chat app entry; its name and icon come from the suite registry. */
const chatApp = (id: AppId, description: string): PlatformEntry => ({
  id,
  name: suiteName(id),
  icon: suiteIcon(id),
  status: 'needs-login',
  supported: true,
  description
})

export const PLATFORMS: PlatformEntry[] = [
  chatApp('slack', 'Connect a Slack workspace and map its messages to project cards.'),
  chatApp('teams', 'Connect a Teams workspace and read messages from project cards.'),
  chatApp('whatsapp', 'Read-only WhatsApp Web session for client communication.'),
  {
    id: 'upwork',
    name: 'Upwork',
    icon: '💼',
    status: 'soon',
    supported: false,
    description: 'Upwork Messages integration coming soon.'
  },
  {
    id: 'discord',
    name: 'Discord',
    icon: '🎮',
    status: 'soon',
    supported: false,
    description: 'Discord server integration coming soon.'
  },
  {
    id: 'google-chat',
    name: 'Google Chat',
    icon: '💭',
    status: 'soon',
    supported: false,
    description: 'Google Chat integration coming soon.'
  }
]

