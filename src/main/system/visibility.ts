import { inWorld, isSystemId, setWorld, worldNow } from '../world'

/** Whether the System user (Domains-Lord) is chosen in the navbar: a view of the world flag (see `main/world.ts`). Everything the system makes has an id that starts with `sys-`. */
export { isSystemId }
export const systemActive = (): boolean => worldNow() === 'system'
/** Returns true when the choice changed. */
export const setSystemActive = (on: boolean): boolean => setWorld(on ? 'system' : 'earth')
export const inSystemView = inWorld
