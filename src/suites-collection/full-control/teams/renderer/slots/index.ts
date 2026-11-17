import { makeSuiteSlots } from '../../../../../components/kit'
import { teamsFacts } from './facts'

/** The pages Teams hands to the right rail. The control page keeps the generic page until it moves into the suite. */
export const teamsSlots = makeSuiteSlots(teamsFacts)
