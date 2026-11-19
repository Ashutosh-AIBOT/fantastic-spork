import type { Fact } from '../../../../../../components/kit'

/** The Slack Web API methods the suite calls, and what each is for. Matches `main/api/`, `main/direct/` and `main/poller/`. */
export const SLACK_API_FACTS: readonly Fact[] = [
  { label: 'auth.test', value: 'Check the token and find who it belongs to' },
  { label: 'team.info', value: 'Name of the workspace', note: 'Checks the token belongs to the workspace.' },
  { label: 'conversations.list', value: 'List channels', note: 'Needs channels:read and groups:read.' },
  { label: 'users.conversations', value: 'List the channels and chats the token user is in' },
  { label: 'conversations.history', value: 'Read messages of a channel', note: 'Needs channels:history and groups:history.' },
  { label: 'conversations.replies', value: 'Read the replies of a thread' },
  { label: 'users.list', value: 'List the people of the workspace' },
  { label: 'users.info', value: 'Read one person' },
  { label: 'chat.postMessage', value: 'Send a message', note: 'Needs chat:write. An agent send is refused in a channel whose Agent write is off.' },
  { label: 'oauth.v2.access', value: 'Exchange the sign-in code for a token', note: 'Only while connecting with OAuth.' }
]

/** What the Slack suite keeps and where. No secret is ever shown, only that it exists. */
export const SLACK_STORAGE_FACTS: readonly Fact[] = [
  { label: 'API token', value: 'Encrypted by the operating system', note: 'Kept in the encrypted token store; the file is readable only by you.' },
  { label: 'Web login (cookies)', value: 'Session partition of the profile', note: 'Cleared by signing out of Slack in the tab or by Re-authenticate.' },
  { label: 'Channel list and settings', value: 'Saved with the project card', note: 'Per channel: dashboard, agent read, agent write, auto-reply.' },
  { label: 'Messages read', value: 'Local history of the card', note: 'Used for the dashboard and the agent. Kept on this computer.' }
]
