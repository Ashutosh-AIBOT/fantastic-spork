// The four setup steps for getting a Slack bot token (shown when the user opens "How to get this token").
import type React from 'react'

export function HowToSteps(): React.ReactElement {
  return (
    <ol className="global-config-howto">
      <li>Create a Slack app at api.slack.com/apps and choose your team workspace.</li>
      <li>
        Add bot scopes: channels:read, groups:read, channels:history, groups:history,
        users:read, chat:write.
      </li>
      <li>Install the app to the workspace and copy the Bot User OAuth Token (xoxb-…).</li>
      <li>Invite the bot to every channel a project will read.</li>
    </ol>
  )
}
