/**
 * registry.ts
 *
 * Central registry for backend platform suites (Slack, Teams, WhatsApp, etc.).
 * Coordinates platform-agnostic channel discovery and message ingestion.
 */

import type {
  PlatformId,
  PlatformMetadata,
  IPlatformBackendAdapter
} from '../../shared/platforms/platform-contract'
import * as suites from '../../All-Scrapping/suites-collection'
import { log } from '../logging'

export const DEFAULT_FALLBACK_ID = 'slack'

export class PlatformBackendRegistry {
  private static instance: PlatformBackendRegistry | null = null
  private adapters = new Map<string, IPlatformBackendAdapter>()
  private defaultIds = new Set<string>()

  public static getInstance(): PlatformBackendRegistry {
    if (!PlatformBackendRegistry.instance) {
      PlatformBackendRegistry.instance = new PlatformBackendRegistry()
      PlatformBackendRegistry.instance.registerDefaultSuites()
    }
    return PlatformBackendRegistry.instance
  }

  /**
   * The ONE registration path. Every suite door exports its adapter as a class named `*PlatformSuite`;
   * each one found is registered under its own `metadata.id`. A new suite needs no edit here.
   */
  public registerDefaultSuites(): void {
    for (const door of Object.values(suites) as Array<Record<string, unknown>>) {
      for (const [name, Ctor] of Object.entries(door)) {
        if (!name.endsWith('PlatformSuite') || typeof Ctor !== 'function') continue
        const adapter = new (Ctor as new () => IPlatformBackendAdapter)()
        const key = adapter.metadata.id.toLowerCase()
        if (!this.adapters.has(key)) this.adapters.set(key, adapter)
        this.defaultIds.add(key)
      }
    }
  }

  /** Register a platform suite adapter */
  public register(platformId: PlatformId, adapter: IPlatformBackendAdapter): void {
    const key = platformId.toLowerCase()
    this.adapters.set(key, adapter)
    log.info(`[PlatformRegistry] Registered platform suite: ${key} (${adapter.metadata.displayName})`)
  }

  /** Check if a platform adapter is registered */
  public has(platformId: PlatformId): boolean {
    return this.adapters.has(platformId.toLowerCase())
  }

  /** Get registered platform adapter with fallback */
  public get(platformId: PlatformId): IPlatformBackendAdapter {
    const key = platformId.toLowerCase()
    const adapter = this.adapters.get(key)
    if (adapter) return adapter

    // Fallback for ids that merely contain a default suite id (e.g. "teams-xyz"); anything else gets the
    // DEFAULT_FALLBACK_ID adapter. Callers rely on this, so it lives here and nowhere else.
    for (const id of this.defaultIds) {
      if (id !== DEFAULT_FALLBACK_ID && key.includes(id) && this.adapters.has(id)) return this.adapters.get(id)!
    }
    if (this.adapters.has(DEFAULT_FALLBACK_ID)) return this.adapters.get(DEFAULT_FALLBACK_ID)!

    throw new Error(`[PlatformRegistry] No adapter registered for platform: "${platformId}"`)
  }

  /** List all registered platforms metadata */
  public list(): PlatformMetadata[] {
    return Array.from(this.adapters.values()).map((a) => a.metadata)
  }

  /** Clear all registered adapters (useful for unit tests) */
  public clear(): void {
    this.adapters.clear()
    this.defaultIds.clear()
  }
}

export const platformBackendRegistry = PlatformBackendRegistry.getInstance()
