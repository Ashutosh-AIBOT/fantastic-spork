import idle from '../../../assets/mascot/idle.png'
import happy from '../../../assets/mascot/happy.png'
import thinking from '../../../assets/mascot/thinking.png'
import searching from '../../../assets/mascot/searching.png'
import excited from '../../../assets/mascot/excited.png'
import sad from '../../../assets/mascot/sad.png'
import surprised from '../../../assets/mascot/surprised.png'
import sleepy from '../../../assets/mascot/sleepy.png'
import error from '../../../assets/mascot/error.png'
import offline from '../../../assets/mascot/offline.png'
import type { MascotExpression } from './mascot-packs'

/** Generated Moscot artwork (see /moscot-assets at the repo root) for the "purple" pack, one real image per expression. Other colour packs fall back to the drawn SVG face until they get their own generated set. */
export const MASCOT_PURPLE_IMAGES: Record<MascotExpression, string> = {
  idle, happy, thinking, searching, excited, sad, surprised, sleepy, error, offline
}
