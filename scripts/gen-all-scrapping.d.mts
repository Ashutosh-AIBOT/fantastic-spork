export function slug(text: string, max?: number): string
export function render(domains: Array<{ n: number; name: string; group: string; sources: number }>, categories: Array<{ key: string; title: string; about: string; people: Array<{ name: string; role: string; country: string }> }>): Record<string, string>
export function currentFiles(): Record<string, string>
