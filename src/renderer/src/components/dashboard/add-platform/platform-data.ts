// Platform list and popular preset links shown on the Add Platform page.
import type { AppId } from '../../../../../shared/types'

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

export const PLATFORMS: PlatformEntry[] = [
  {
    id: 'slack',
    name: 'Slack',
    icon: '💬',
    status: 'needs-login',
    supported: true,
    description: 'Connect a Slack workspace and map its messages to project cards.'
  },
  {
    id: 'teams',
    name: 'Microsoft Teams',
    icon: '👥',
    status: 'needs-login',
    supported: true,
    description: 'Connect a Teams workspace and read messages from project cards.'
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    icon: '📱',
    status: 'needs-login',
    supported: true,
    description: 'Read-only WhatsApp Web session for client communication.'
  },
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

