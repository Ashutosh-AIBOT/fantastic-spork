import type { SuiteFacts } from '../../../../../../components/kit'

/** What the WhatsApp suite says about itself. WhatsApp Web has no public API: the suite reads the page. */
export const whatsappFacts: SuiteFacts = {
  suiteId: 'whatsapp',
  name: 'WhatsApp',
  apis: {
    intro: 'WhatsApp Web has no public API. The suite reads the web page of the signed-in tab and sends through the same page.',
    caption: 'How the suite talks to WhatsApp',
    rows: [
      { label: 'web.whatsapp.com', value: 'Chat list and messages read from the page', note: 'Needs the QR login of the profile.' },
      { label: 'Send', value: 'Types the message into the open chat', note: 'An agent send is refused in a chat whose Agent write is off.' }
    ]
  },
  storage: [
    { label: 'Web login', value: 'Session partition of the profile', note: 'Cleared by logging out in the tab or by Re-authenticate.' },
    { label: 'Chat list and settings', value: 'Saved with the project card', note: 'Per chat: dashboard, agent read, agent write, auto-reply.' },
    { label: 'Messages read', value: 'Local history of the card', note: 'Kept on this computer.' }
  ],
  permissions: [
    { label: 'Agent write', value: 'Saved per chat. The agent send is refused when it is off.' },
    { label: 'Auto-reply', value: 'Saved per chat. It never grants write by itself.' },
    { label: 'read-messages', value: 'Declared by the suite; the app does not check it yet' },
    { label: 'send-messages', value: 'Declared by the suite; the app does not check it yet' }
  ],
  actions: [
    { label: 'read_chat', value: 'Read a chat', note: 'Declared permission: read-messages' },
    { label: 'send_message', value: 'Send a message to a chat', note: 'Declared permission: send-messages' }
  ],
  rules: [
    { label: 'Agent send', value: 'The saved Agent write switch of the chat decides' },
    { label: 'No saved entry', value: 'A chat the agent resolves from messages with no saved entry defaults to write on' },
    { label: 'Result', value: 'A failed send is shown as failed with the reason' }
  ]
}
