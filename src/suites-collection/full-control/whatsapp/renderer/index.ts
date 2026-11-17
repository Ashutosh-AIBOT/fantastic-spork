// Door for the renderer side of the whatsapp suite (kept apart from ../index.ts so React code never enters the main process).
export * from './WhatsAppControlModal'
import { WhatsAppControlPage } from './control-page'

import { whatsappSlots } from './slots'
export { whatsappSlots }
export const suiteSurface = { slots: whatsappSlots, controlPage: WhatsAppControlPage }
