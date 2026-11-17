import type { App } from 'electron'

/**
 * Command-line switches that must be set before the app is ready.
 *
 * Software rendering (no GPU) keeps the app working on machines with broken drivers.
 * The occlusion and backgrounding switches matter for the embedded site views: without them Chromium can decide
 * that a view is hidden (page visibility "hidden", no painting) even though it is attached to a visible window,
 * and the tab shows an empty grey area (seen on Linux/X11).
 */
export function applyChromiumSwitches(app: App): void {
  app.disableHardwareAcceleration()
  const flags = ['disable-gpu', 'no-sandbox', 'disable-dev-shm-usage', 'disable-gpu-compositing', 'disable-renderer-backgrounding', 'disable-backgrounding-occluded-windows']
  for (const flag of flags) app.commandLine.appendSwitch(flag)
  app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion')
}
