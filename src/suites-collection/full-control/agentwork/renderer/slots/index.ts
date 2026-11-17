import { makeSuiteSlots } from '../../../../../components/kit'
import { agentworkFacts } from './facts'

/** The pages AgentWork hands to the right rail. The control page keeps the generic page until it moves into the suite. */
export const agentworkSlots = makeSuiteSlots(agentworkFacts)
