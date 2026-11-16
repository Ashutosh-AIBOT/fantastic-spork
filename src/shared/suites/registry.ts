import { matchSuite } from './match'
import type { SiteSuiteManifest, SuiteCapability } from './types'
import { validateManifest } from './validate'

export interface SuiteRegistry {
  /** Adds a suite. Throws with every problem listed when the manifest is invalid or its id/address is taken. */
  register(manifest: SiteSuiteManifest): void
  get(id: string): SiteSuiteManifest | undefined
  list(): SiteSuiteManifest[]
  /** The suite that owns this address (typed text or tab URL), or null. */
  match(input: string): SiteSuiteManifest | null
  withCapability(capability: SuiteCapability): SiteSuiteManifest[]
}

const patternKey = (host: string, prefix?: string): string => `${host}|${(prefix ?? '').replace(/\/+$/, '')}`

export function createSuiteRegistry(initial: readonly SiteSuiteManifest[] = []): SuiteRegistry {
  const suites = new Map<string, SiteSuiteManifest>()
  const claimed = new Map<string, string>() // pattern key -> suite id

  const registry: SuiteRegistry = {
    register(manifest) {
      const errors = validateManifest(manifest)
      if (errors.length) throw new Error(`Suite "${manifest?.id ?? '?'}" is not valid:\n- ${errors.join('\n- ')}`)
      if (suites.has(manifest.id)) throw new Error(`Suite id "${manifest.id}" is already registered.`)
      for (const p of manifest.urlPatterns) {
        const owner = claimed.get(patternKey(p.host, p.pathPrefix))
        if (owner) throw new Error(`Suite "${manifest.id}" claims ${p.host}${p.pathPrefix ?? ''}, which suite "${owner}" already owns.`)
      }
      for (const p of manifest.urlPatterns) claimed.set(patternKey(p.host, p.pathPrefix), manifest.id)
      suites.set(manifest.id, Object.freeze({ ...manifest }))
    },
    get: (id) => suites.get(id),
    list: () => [...suites.values()],
    match: (input) => matchSuite([...suites.values()], input),
    withCapability: (c) => [...suites.values()].filter((s) => s.capabilities?.includes(c))
  }
  initial.forEach((m) => registry.register(m))
  return registry
}
