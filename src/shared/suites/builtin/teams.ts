import type { SiteSuiteManifest } from '../types'

export const teamsSuite: SiteSuiteManifest = {
  id: 'teams',
  name: 'Microsoft Teams',
  shortName: 'Teams',
  icon: '👥',
  accent: '#3b82f6',
  description: 'Microsoft Teams: teams, chats, agent send and read, scheduled sync.',
  urlPatterns: [{ host: 'teams.microsoft.com' }, { host: 'teams.live.com' }, { host: 'teams.cloud.microsoft' }],
  capabilities: ['control-panel', 'agent-control', 'split-view', 'channels', 'schedule', 'commands'],
  commands: [
    { name: 'send', description: 'Post exact text to a chat: @teams #chat /send : text' },
    { name: 'ai-ans', description: 'Write an answer and post it: @teams #chat /ai-ans : request' },
    { name: 'ask', description: 'Answer in chat only, nothing is posted: @teams #chat /ask : question' }
  ],
  platformId: 'teams',
  sessionScope: 'profile',
  homeUrl: 'https://teams.microsoft.com/v2/',
  hasWorkspaces: true,
  loginKind: 'microsoft'
}
