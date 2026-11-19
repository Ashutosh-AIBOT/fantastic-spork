import { makeSuiteSlots } from '../../../../../../components/kit'
import { whatsappFacts } from './facts'

/** The pages WhatsApp hands to the right rail. The control page is supplied separately as `suiteSurface.controlPage` (`../control-page`). */
export const whatsappSlots = makeSuiteSlots(whatsappFacts)
