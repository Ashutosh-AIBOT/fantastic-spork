/**
 * platforms/index.ts
 *
 * Bootstraps the platform registry. The registry registers every suite adapter itself (registry.ts);
 * this only makes sure that has happened.
 */

import { platformBackendRegistry } from './registry'

export function initializePlatformSuites(): void {
  platformBackendRegistry.registerDefaultSuites()
}

export { platformBackendRegistry }
