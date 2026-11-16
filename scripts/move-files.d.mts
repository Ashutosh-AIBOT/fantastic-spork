export function applyMoves(
  files: Record<string, string>,
  moves: Array<{ from: string; to: string }>,
  keep?: string[]
): { files: Record<string, string>; map: Map<string, string> }
