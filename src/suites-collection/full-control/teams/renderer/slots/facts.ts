import type { SuiteFacts } from '../../../../../components/kit'

/** What the Teams suite says about itself. */
export const teamsFacts: SuiteFacts = {
  suiteId: 'teams',
  name: 'Teams',
  apis: {
    intro: 'The suite reads the Microsoft Teams web app of the signed-in tab and sends through the same page.',
    caption: 'How the suite talks to Teams',
    rows: [
      { label: 'teams.microsoft.com', value: 'Chat list and messages read from the page', note: 'Needs the Microsoft login of the profile.' },
      { label: 'Send', value: 'Types the message into the open chat', note: 'Only in chats and channels where Agent write is on.' }
    ]
  },
  storage: [
    { label: 'Web login', value: 'Session partition of the profile', note: 'Cleared by logging out in the tab or by Re-authenticate.' },
    { label: 'Chat and channel list', value: 'Saved with the project card', note: 'Per chat or channel: dashboard, agent read, agent write, auto-reply.' },
    { label: 'Messages read', value: 'Local history of the card', note: 'Kept on this computer.' }
  ],
  permissions: [
    { label: 'read-messages', value: 'Needed to read a chat' },
    { label: 'send-messages', value: 'Needed to send, after a check per chat' }
  ],
  actions: [
    { label: 'read_chat', value: 'Read a chat', note: 'Permission: read-messages' },
    { label: 'send_message', value: 'Send a message to a chat', note: 'Permission: send-messages' }
  ],
  rules: [
    { label: 'Read', value: 'Only chats and channels where Agent read is on' },
    { label: 'Send', value: 'Only chats and channels where Agent write is on, after a permission check' },
    { label: 'Result', value: 'A failed send is shown as failed with the reason' }
  ]
}
