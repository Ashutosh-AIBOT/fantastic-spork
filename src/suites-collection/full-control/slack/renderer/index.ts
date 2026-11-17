import { slackSlots } from './slots'
// Door for the renderer side of the Slack suite (kept apart from ../index.ts so React code never enters the main process).
export { AgentKeyPanel, type AgentKeyPanelProps } from './AgentKeyPanel'
export * from './SlackViewport'
export * from './slack-manifest'
export { default as CardLiveSlackEmbed } from './CardLiveSlackEmbed'
export { default as SlackChatTab } from './SlackChatTab'
export { useSlackChannels } from './channels/useSlackChannels'
export { slackSlots } from './slots'
export const suiteSurface = { slots: slackSlots }
