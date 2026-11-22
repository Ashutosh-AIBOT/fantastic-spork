export const BASE: number
export const SECTIONS: Record<'life' | 'business' | 'study' | 'social' | 'news', string>
export interface LeaderSite { id: string; host: string; status: string; name: string; url: string; use: string; section: string; hint?: Record<string, unknown> }
export function sitesOf(person: unknown, slug: string): LeaderSite[]
export function collect(categories?: unknown, dir?: string): { fields: Array<{ key: string; title: string; about: string; people: Array<{ slug: string; name: string; role: string; country: string; domain: number }> }>; people: Record<string, unknown> }
export function merge(a: { leaders: ReturnType<typeof collect>; registry: { sites: Array<Record<string, unknown> & { id: string }> }; sources: { sites: Record<string, Array<Record<string, unknown> & { id: string }>> }; hints: { sites: Record<string, Record<string, unknown>> } }): { sites: number; rows: number }
export const NOT_READ: Record<string, [string, string, (handle: string) => string]>
export function hostOf(url: string): string
