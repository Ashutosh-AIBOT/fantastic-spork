import { makeSuiteSlots } from '../../../../../../components/kit'
import { teamsFacts } from './facts'

/** The pages Teams hands to the right rail. The control page is supplied separately as `suiteSurface.controlPage` (`../control-page`). */
export const teamsSlots = makeSuiteSlots(teamsFacts)
