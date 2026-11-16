/**
 * platforms/index.ts
 *
 * Bootstraps and registers all default platform suites into PlatformBackendRegistry.
 */

import { platformBackendRegistry } from './registry'
import { SlackPlatformSuite } from '../../suites-collection/full-control/slack'
import { TeamsPlatformSuite } from '../../suites-collection/full-control/teams'
import { WhatsAppPlatformSuite } from '../../suites-collection/full-control/whatsapp'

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
