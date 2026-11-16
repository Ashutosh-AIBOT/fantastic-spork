import { assertSafeId, isSafeId } from './ids'

/** What a browser session belongs to. The company id is always part of the name, so companies can never share one. */
export type PartitionScope =
  | { kind: 'card-tab'; companyId: string; cardId: string; tabId: string }
  | { kind: 'global-account'; companyId: string; profileId: string; linkId: string }
  | { kind: 'profile'; companyId: string; profileId: string }

const PREFIX = 'persist:co.'

/** The only place a session partition name is built. */
export function partitionFor(scope: PartitionScope): string {
  const co = assertSafeId('companyId', scope.companyId)
  switch (scope.kind) {
    case 'card-tab':
      return `${PREFIX}${co}.card.${assertSafeId('cardId', scope.cardId)}.tab.${assertSafeId('tabId', scope.tabId)}`
    case 'global-account':
      return `${PREFIX}${co}.global.${assertSafeId('profileId', scope.profileId)}.${assertSafeId('linkId', scope.linkId)}`
    case 'profile':
      return `${PREFIX}${co}.profile.${assertSafeId('profileId', scope.profileId)}`
  }
}

/** Read a v2 name back into its scope; null for anything else. */
export function parsePartition(name: string): PartitionScope | null {
  if (typeof name !== 'string' || !name.startsWith(PREFIX)) return null
  const p = name.slice(PREFIX.length).split('.')
  if (!p.every(isSafeId)) return null
  const [companyId, kind] = p
  if (kind === 'card' && p.length === 5 && p[3] === 'tab') return { kind: 'card-tab', companyId, cardId: p[2], tabId: p[4] }
  if (kind === 'global' && p.length === 4) return { kind: 'global-account', companyId, profileId: p[2], linkId: p[3] }
  if (kind === 'profile' && p.length === 3) return { kind: 'profile', companyId, profileId: p[2] }
  return null
}

/** Old hand-written names; kept working until the migration (A03) maps them. */
export function isLegacyPartition(name: string): boolean {
  return typeof name === 'string' && /^persist:(card-.+|profile-.+-link-.+|slack|teams|whatsapp)$/.test(name)
}
