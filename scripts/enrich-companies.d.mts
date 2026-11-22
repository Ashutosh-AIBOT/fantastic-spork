export function researchCompany(company: { name: string; about: string; country: string; stage: string }, rounds?: unknown[], get?: (url: string) => Promise<unknown>): Promise<Record<string, unknown> | null>
export function resolveCompany(name: string, about: string, get?: (url: string) => Promise<unknown>): Promise<string | null>
