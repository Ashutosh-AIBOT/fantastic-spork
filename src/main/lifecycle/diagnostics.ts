import { app } from 'electron'
import { log } from '../logging'
import { redact } from '../../shared/trace'
import { traceHub } from '../trace'
import { Disposables } from './disposables'
import { installProcessGuards, type GuardTarget } from './process-guards'

/**
 * Start the always-on diagnostics: trace expiry timer, and a safety net that logs errors nobody handled.
 * Everything it starts is stopped when the app quits.
 */
export function startDiagnostics(target: GuardTarget = process as unknown as GuardTarget): Disposables {
  const owner = new Disposables()
  traceHub.start(owner)
  owner.add(
    installProcessGuards(target, {
      report: (kind, error) => { log.error(`${kind}`, { error: redact(error) }, 'error') },
      onStorm: (count) => { log.error(`error storm: ${count} unhandled errors within 5 seconds`, undefined, 'error') }
    })
  )
  app.once('will-quit', () => owner.dispose())
  return owner
}
