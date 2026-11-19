export function linksOnDisk(base?: string): Map<string, number>
export function missingRows(dir: string, base?: string): { rows: number; missing: Array<{ file: string; line: number; name: string; url: string; host: string }> }
