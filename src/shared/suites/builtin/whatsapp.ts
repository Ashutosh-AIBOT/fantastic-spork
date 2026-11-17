import type { SiteSuiteManifest } from '../types'

export const whatsappSuite: SiteSuiteManifest = {
  id: 'whatsapp',
  name: 'WhatsApp',
  icon: '📱',
  accent: '#22c55e',
  description: 'WhatsApp Web: chats and contacts, agent send and read, scheduled sync.',
  urlPatterns: [{ host: 'web.whatsapp.com' }],
  capabilities: ['control-panel', 'agent-control', 'split-view', 'channels', 'schedule', 'commands'],
  commands: [
    { name: 'send', description: 'Send exact text to a chat: @whatsapp #chat /send : text' },
    { name: 'ai-ans', description: 'Write an answer and send it: @whatsapp #chat /ai-ans : request' },
    { name: 'ask', description: 'Answer in chat only, nothing is sent: @whatsapp #chat /ask : question' }
  ],
  platformId: 'whatsapp',
  sessionScope: 'profile',
  homeUrl: 'https://web.whatsapp.com/',
  background: '#111B21',
  loginKind: 'qr'
}
