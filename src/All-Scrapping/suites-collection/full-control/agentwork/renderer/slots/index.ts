import { makeSuiteSlots } from '../../../../../../components/kit'
import { agentworkFacts } from './facts'

/** The pages AgentWork hands to the right rail. AgentWork has no `controlPage` yet; the app falls back to the Slack page for it. */
export const agentworkSlots = makeSuiteSlots(agentworkFacts)
