/**
 * platforms/index.ts
 *
 * Bootstraps and registers all default platform suites into PlatformBackendRegistry.
 */

import { platformBackendRegistry } from './registry'
import { SlackPlatformSuite } from './slack'
import { TeamsPlatformSuite } from './teams'
import { WhatsAppPlatformSuite } from './whatsapp'

export function initializePlatformSuites(): void {
  if (!platformBackendRegistry.has('slack')) {
    platformBackendRegistry.register('slack', new SlackPlatformSuite())
  }
  if (!platformBackendRegistry.has('teams')) {
    platformBackendRegistry.register('teams', new TeamsPlatformSuite())
  }
  if (!platformBackendRegistry.has('whatsapp')) {
    platformBackendRegistry.register('whatsapp', new WhatsAppPlatformSuite())
  }
}

export { platformBackendRegistry }
