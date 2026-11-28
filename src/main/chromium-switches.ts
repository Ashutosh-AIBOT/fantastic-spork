import './runtime-env' // first import of the main process (see runtime-env.ts)
import { app, type App } from 'electron'

/**
 * Command-line switches that must be set before the app is ready.
 *
 * Software rendering (no GPU) keeps the app working on machines with broken drivers.
 * The occlusion and backgrounding switches matter for the embedded site views: without them Chromium can decide
 * that a view is hidden (page visibility "hidden", no painting) even though it is attached to a visible window,
 * and the tab shows an empty grey area (seen on Linux/X11).
 */
export function applyChromiumSwitches(app: App, env: NodeJS.ProcessEnv = process.env): void {
  // COSMIC_GPU=1 turns the graphics card on: much smoother scrolling and animation, but on broken drivers it can show a blank window.
  const gpu = env.COSMIC_GPU === '1'
  if (!gpu) app.disableHardwareAcceleration()
  const flags = ['no-sandbox', 'disable-dev-shm-usage', 'disable-renderer-backgrounding', 'disable-backgrounding-occluded-windows', ...(gpu ? [] : ['disable-gpu', 'disable-gpu-compositing'])]
  for (const flag of flags) app.commandLine.appendSwitch(flag)
  app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion')
}

/**
 * Whether embedded site views and login windows ask for Electron's own renderer sandbox. The app already runs Chromium with `--no-sandbox`;
 * on such machines a view created with `sandbox: true` never starts its renderer (the page loads as ERR_FAILED and stays an empty area), so it is asked for only when the sandbox is on.
 */
export const viewSandbox = (): boolean => !app?.commandLine?.hasSwitch?.('no-sandbox')
