import React from 'react'
import { AGENT_ANSWER_CSS } from './agent-answer.css'
import { AGENT_PAGE_CSS } from './agent-page.css'

/** The styles of the agent screens, once per screen that uses them. */
export function AgentStyles(): React.JSX.Element { return <style data-testid="agent-styles">{AGENT_PAGE_CSS}{AGENT_ANSWER_CSS}</style> }
