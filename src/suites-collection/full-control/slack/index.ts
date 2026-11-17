// Public door of the Slack suite (main process side). Outside code imports the suite only through this file.
// The screens have their own door: ./renderer
export { createSlackChildAgent, type SlackResult } from './main/child-agent'
export type { SlackPort, SlackSendResult, SlackMessage } from './main/port'
export { SLACK_INTENT_PERMISSION, isSlackIntent, type SlackIntent, type SlackChannelAccess } from './shared/permissions'
export { connectWorkspaceForProfile, type OauthConfig, type OauthFlowDeps } from './main/api/oauth-flow'
export * from './main/api/slack-api-client'
export * from './main/api/token-store'
export * from './main/reader/slack-reader-view'
export * from './main/reader/session-token-extractor'
export * from './main/platform'
export * from './main/api/slack-scopes'
export * from './main/api/slack-throttle'
export * from './main/send/slack-send-errors'
