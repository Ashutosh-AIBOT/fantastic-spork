import './runtime-env' // first import of the main process (see runtime-env.ts)
import { app, type App } from 'electron'
import { existsSync } from 'node:fs'
import { atomicWriteFileSync } from './storage/atomic-write'
import { join } from 'node:path'

/**
 * Command-line switches that must be set before the app is ready.
 *
 * The graphics card is used when available; software rendering is the fallback for machines with broken drivers.
 * The occlusion and backgrounding switches matter for the embedded site views: without them Chromium can decide
 * that a view is hidden (page visibility "hidden", no painting) even though it is attached to a visible window,
 * and the tab shows an empty grey area (seen on Linux/X11).
 */
export function applyChromiumSwitches(app: App, env: NodeJS.ProcessEnv = process.env, gpuOff: () => boolean = gpuMarked): void {
  // The graphics card is used when there is one. It is switched off (software drawing) when COSMIC_GPU=0, or after the
  // graphics process crashed once (see watchGpu): then the next start is safe on broken drivers.
  const gpu = env.COSMIC_GPU !== '0' && !gpuOff()
  if (!gpu) app.disableHardwareAcceleration()
  const flags = ['no-sandbox', 'disable-dev-shm-usage', 'disable-renderer-backgrounding', 'disable-backgrounding-occluded-windows', ...(gpu ? [] : ['disable-gpu', 'disable-gpu-compositing'])]
  for (const flag of flags) app.commandLine.appendSwitch(flag)
  app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion')
  if (gpu) watchGpu(app)
}

const markerPath = (): string => join(app.getPath('userData'), 'gpu-off')
function gpuMarked(): boolean { try { return existsSync(markerPath()) } catch { return false } }

/** If the graphics process crashes or cannot start, remember it and restart once in software mode (delete the file `gpu-off` in the app data folder to try the graphics card again). */
export function watchGpu(app: App): void {
  app.on('child-process-gone', (_e, d) => {
    if (d.type !== 'GPU' || d.reason === 'clean-exit' || d.reason === 'killed' || gpuMarked()) return
    try { atomicWriteFileSync(markerPath(), new Date().toISOString()) } catch { return }
    app.relaunch(); app.exit(0)
  })
}

/**
 * Whether embedded site views and login windows ask for Electron's own renderer sandbox. The app already runs Chromium with `--no-sandbox`;
 * on such machines a view created with `sandbox: true` never starts its renderer (the page loads as ERR_FAILED and stays an empty area), so it is asked for only when the sandbox is on.
 */
export const viewSandbox = (): boolean => !app?.commandLine?.hasSwitch?.('no-sandbox')
