export function renderDoor(entries: string[], kind: string): string
export function renderDoors(
  registry: { cards: string[]; suites: string[] },
  hasIndex: (relPath: string) => boolean
): Record<string, string>
export function currentDoors(): Record<string, string>
