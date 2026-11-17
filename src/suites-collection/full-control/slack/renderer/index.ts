import { slackSlots } from './slots'
import { SlackControlPage } from './control-page'
// Door for the renderer side of the Slack suite (kept apart from ../index.ts so React code never enters the main process).
export { AgentKeyPanel, type AgentKeyPanelProps } from './AgentKeyPanel'
export * from './SlackViewport'
export * from './slack-manifest'
export { default as CardLiveSlackEmbed } from './CardLiveSlackEmbed'
export { default as SlackChatTab } from './SlackChatTab'
export { useSlackChannels } from './channels/useSlackChannels'
export { slackSlots } from './slots'
export { SlackControlPage, type SlackControlPageProps } from './control-page'
export const suiteSurface = { slots: slackSlots, controlPage: SlackControlPage }
export { default as TeamSlackSettings } from './team-settings/TeamSlackSettings'
