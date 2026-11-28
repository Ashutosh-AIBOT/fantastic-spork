export interface ConnectorEntry { id: string; name: string; description: string; category: string; link: string; auth: string[]; categories: string[]; actions: number; reads: number }

const str = (src: string, key: string): string => new RegExp(`\\b${key}:\\s*"((?:[^"\\\\]|\\\\.)*)"`).exec(src)?.[1] ?? ''
const list = (src: string, key: string): string[] => { const m = new RegExp(`\\b${key}:\\s*\\[([^\\]]*)\\]`).exec(src)?.[1] ?? ''; return [...m.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((x) => x[1]!) }

/**
 * One provider of the open-connector repo, read as text from its `definition.ts` (the code is never loaded or run): service id, display name,
 * categories, sign-in kinds, home page. `actionsSource` (its actions.ts) only gives a count of actions.
 */
export function parseConnectorDefinition(definition: string, actionsSource = ''): ConnectorEntry | null {
  const service = str(definition, 'service') || /\bconst service\s*=\s*"([^"]+)"/.exec(definition)?.[1] || ''; const name = str(definition, 'displayName'); if (!service || !name) return null
  const categories = list(definition, 'categories'); const auth = list(definition, 'authTypes')
  const home = str(definition, 'homepageUrl')
  return { id: service, name, description: `${name} (${auth.join(', ') || 'no sign-in listed'})`, category: categories[0] ?? 'Other', categories, auth, link: /^https?:\/\//.test(home) ? home : '', actions: (actionsSource.match(/action\(\{\s*name:\s*"/g) ?? []).length, reads: (actionsSource.match(/operationType:\s*"read"/g) ?? []).length }
}
