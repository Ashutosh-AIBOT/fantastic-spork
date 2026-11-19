// Door for the renderer side of the whatsapp suite (kept apart from ../index.ts so React code never enters the main process).
import { WhatsAppControlPage } from './control-page'
import { whatsappSlots } from './slots'

export { whatsappSlots }
export { WhatsAppControlPage, type WhatsAppControlPageProps } from './control-page'
export const suiteSurface = { slots: whatsappSlots, controlPage: WhatsAppControlPage }
