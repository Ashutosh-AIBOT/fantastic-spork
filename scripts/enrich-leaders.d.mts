export function research(person: { name: string; role: string; country: string }, get?: (url: string) => Promise<unknown>): Promise<Record<string, unknown> | null>
export function resolve(name: string, role: string, get?: (url: string) => Promise<unknown>): Promise<string | null>
export function getJson(url: string, fetcher?: typeof fetch): Promise<unknown>
