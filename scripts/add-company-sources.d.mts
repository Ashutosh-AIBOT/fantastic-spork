export const BASE: number
export const SECTIONS: Record<'overview' | 'funding' | 'team' | 'social' | 'news', string>
export interface CompanySite { id: string; host: string; status: string; name: string; url: string; use: string; section: string; hint?: Record<string, unknown> }
export function sitesOf(company: unknown, slug: string): CompanySite[]
export function collect(domains?: unknown, dir?: string): { fields: Array<{ key: string; title: string; about: string; people: Array<{ slug: string; name: string; role: string; country: string; domain: number }> }>; people: Record<string, unknown> }
export function merge(a: { companies: ReturnType<typeof collect>; registry: { sites: Array<Record<string, unknown> & { id: string }> }; sources: { sites: Record<string, Array<Record<string, unknown> & { id: string }>> }; hints: { sites: Record<string, Record<string, unknown>> } }): { sites: number; rows: number }
