import type { SiteSuiteManifest } from '../types'

export const slackSuite: SiteSuiteManifest = {
  id: 'slack',
  name: 'Slack',
  icon: '💬',
  accent: '#a855f7',
  description: 'Slack workspaces: channels, direct messages, agent send and read, scheduled sync.',
  urlPatterns: [{ host: 'app.slack.com' }, { host: '*.slack.com' }],
  capabilities: ['control-panel', 'agent-control', 'split-view', 'channels', 'schedule', 'commands'],
  commands: [
    { name: 'send', description: 'Post exact text to a channel: @slack #channel /send : text' },
    { name: 'ai-ans', description: 'Write an answer and post it: @slack #channel /ai-ans : request' },
    { name: 'ask', description: 'Answer in chat only, nothing is posted: @slack #channel /ask : question' }
  ],
  platformId: 'slack',
  sessionScope: 'profile',
  homeUrl: 'https://app.slack.com/client',
  hasWorkspaces: true,
  workspaceApi: true,
  loginKind: 'google-sso'
}
