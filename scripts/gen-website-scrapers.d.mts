export function renderSiteDoor(
  sites: Array<{ id: string; kind: string; status: string }>,
  kind: string
): string
export function validateCustomFolders(
  sites: Array<{ id: string; status: string; kind?: string }>,
  idsWithFolder: Set<string>
): void
export function currentDoors(): Record<string, string>
