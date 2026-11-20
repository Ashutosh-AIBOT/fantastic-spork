/** Whether the System user (Domains-Lord) is chosen in the navbar. The company, profile and card lists show only the system's items while it is, and only the person's own items while it is not. Everything the system makes has an id that starts with `sys-`. */
let active = false

export const isSystemId = (id: unknown): boolean => typeof id === 'string' && id.startsWith('sys-')
export const systemActive = (): boolean => active
/** Returns true when the choice changed. */
export function setSystemActive(on: boolean): boolean { const changed = active !== on; active = on; return changed }
export const inSystemView = <T extends { id: string }>(items: readonly T[]): T[] => items.filter((i) => isSystemId(i.id) === active)
