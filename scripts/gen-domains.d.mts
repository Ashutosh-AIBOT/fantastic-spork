export interface DomainEntry { n: number; name: string; group: string; sources: number; removed?: boolean }
export function parseIndex(text: string): DomainEntry[]
export function mergeDomains(existing: DomainEntry[], fresh: DomainEntry[]): DomainEntry[]
