import { makeSuiteSlots } from '../../../../../components/kit'
import { whatsappFacts } from './facts'

/** The pages WhatsApp hands to the right rail. The control page keeps the generic page until it moves into the suite. */
export const whatsappSlots = makeSuiteSlots(whatsappFacts)
