import data from './domains.json'

/**
 * The knowledge domains the Domains dropdown offers. The list lives in `domains.json`.
 *   n         permanent id. A card saves this number, so it is never renumbered or reused.
 *   removed   true = hidden from every list; cards that already use it keep showing its name.
 * To add a domain: append an entry with a new, unused `n`. To retire one: set `"removed": true`; never delete the entry.
 * `npm run gen:domains` re-imports names, groups and counts from Domain_Sources_v2 without touching the ids.
 */
export interface KnowledgeDomain { n: number; name: string; group: string; sources: number; removed?: boolean }

const ALL: readonly KnowledgeDomain[] = data as KnowledgeDomain[]

/** The domains shown in the lists. */
export const KNOWLEDGE_DOMAINS: readonly KnowledgeDomain[] = ALL.filter((d) => !d.removed)

/** A domain by its id; retired domains are found too, so a card that used one still shows its name. */
export const domainByNumber = (n: number | null | undefined): KnowledgeDomain | undefined => ALL.find((d) => d.n === n)
