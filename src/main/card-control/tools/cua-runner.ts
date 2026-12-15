import { execFile, spawn } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const defaultExecFileAsync = promisify(execFile)

export const CUA_ALLOWED_TOOLS = new Set([
  'list_apps',
  'list_windows',
  'launch_app',
  'bring_to_front',
  'get_window_state',
  'get_desktop_state',
  'click',
  'double_click',
  'right_click',
  'move_cursor',
  'drag',
  'type_text',
  'press_key',
  'hotkey',
  'scroll',
  'set_value',
  'clipboard_read',
  'clipboard_write',
  'run_steps',
  'browser_prepare',
  'browser_navigate',
  'browser_click',
  'browser_type',
  'get_browser_state',
  'invoke_menu',
  'start_session',
  'end_session',
  'zoom',
  'verify_state'
])

export interface CuaRunnerDeps {
  execFileAsync?: (file: string, args: string[], opts: Record<string, unknown>) => Promise<{ stdout: string; stderr: string }>
  spawnFn?: typeof spawn
  sleep?: (ms: number) => Promise<void>
  findDriver?: () => string | null
}

/** Resolve the installed cua-driver binary on Linux, macOS, or Windows. */
export function findCuaDriver(): string | null {
  const fromEnv = process.env.COSMIC_CUA_DRIVER?.trim()
  if (fromEnv && existsSync(fromEnv)) return fromEnv
  const candidates = [
    join(homedir(), '.local', 'bin', process.platform === 'win32' ? 'cua-driver.exe' : 'cua-driver')
  ]
  const hermesTools = join(homedir(), '.hermes', 'tools')
  if (existsSync(hermesTools)) {
    try {
      const dirs = readdirSync(hermesTools).filter((d) => d.startsWith('cua-driver-')).sort().reverse()
      for (const dir of dirs) {
        candidates.push(join(hermesTools, dir, process.platform === 'win32' ? 'cua-driver.exe' : 'cua-driver'))
      }
    } catch { /* ignore */ }
  }
  for (const c of candidates) {
    if (existsSync(c)) return c
  }
  return null
}

function cuaEnv(): NodeJS.ProcessEnv {
  return { ...process.env, CUA_DRIVER_RS_ENABLE_WAYLAND: process.env.CUA_DRIVER_RS_ENABLE_WAYLAND || '1' }
}

const defaultSleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

/** Check whether cua-driver daemon is running; start it detached and verify status loop if needed. */
export async function ensureCuaDaemon(
  bin = findCuaDriver(),
  deps?: CuaRunnerDeps
): Promise<{ ok: boolean; bin: string | null; error?: string }> {
  const exe = bin ?? 'cua-driver'
  const runExec = deps?.execFileAsync ?? (defaultExecFileAsync as NonNullable<CuaRunnerDeps['execFileAsync']>)
  const runSpawn = deps?.spawnFn ?? spawn
  const sleep = deps?.sleep ?? defaultSleep

  try {
    await runExec(exe, ['status'], { env: cuaEnv(), timeout: 5_000 })
    return { ok: true, bin: exe }
  } catch {
    try {
      const child = runSpawn(exe, ['serve'], { env: cuaEnv(), detached: true, stdio: 'ignore' })
      // A missing binary fails ASYNCHRONOUSLY ('error' event), not by throwing here.
      // Without this listener the ENOENT becomes an unhandled exception.
      let spawnError: Error | null = null
      if (typeof child.on === 'function') {
        child.on('error', (e: Error) => { spawnError = e })
      }
      child.unref()
      for (let attempt = 0; attempt < 4; attempt++) {
        if (spawnError) return { ok: false, bin: bin ?? null, error: (spawnError as Error).message }
        await sleep(450)
        try {
          await runExec(exe, ['status'], { env: cuaEnv(), timeout: 3_000 })
          return { ok: true, bin: exe }
        } catch { /* retry status check */ }
      }
      return { ok: false, bin: exe, error: 'cua-driver daemon did not respond to status checks after launch' }
    } catch (e) {
      return { ok: false, bin: bin ?? null, error: e instanceof Error ? e.message : String(e) }
    }
  }
}

/** Enable KWin window capture/activation on KDE Plasma Wayland (best-effort, no sudo). */
export async function enableKwinCapture(bin = findCuaDriver(), deps?: CuaRunnerDeps): Promise<boolean> {
  if (!bin) return false
  const runExec = deps?.execFileAsync ?? (defaultExecFileAsync as NonNullable<CuaRunnerDeps['execFileAsync']>)
  try {
    await runExec(bin, ['kwin-capture', 'on'], { env: cuaEnv(), timeout: 5_000 })
    return true
  } catch {
    return false
  }
}

/** Invoke an allowlisted cua-driver MCP tool through the running daemon. */
export async function callCuaTool(
  toolName: string,
  args: Record<string, unknown> = {},
  deps?: CuaRunnerDeps
): Promise<{ ok: boolean; tool: string; result?: unknown; screenshotPath?: string; error?: string }> {
  if (!CUA_ALLOWED_TOOLS.has(toolName)) {
    throw new Error(`Unsupported or non-allowlisted computer_use_action tool: ${toolName}`)
  }
  const resolvedBin = deps?.findDriver ? deps.findDriver() : findCuaDriver()
  const daemon = await ensureCuaDaemon(resolvedBin, deps)
  if (!daemon.ok || !daemon.bin) {
    return { ok: false, tool: toolName, error: daemon.error ?? 'cua-driver binary not found' }
  }
  const runExec = deps?.execFileAsync ?? (defaultExecFileAsync as NonNullable<CuaRunnerDeps['execFileAsync']>)
  const rawShot = typeof args.screenshot_out_file === 'string' ? args.screenshot_out_file.trim() : ''
  const cleanArgs = { ...args }
  delete cleanArgs.screenshot_out_file
  const cliArgs = ['call', toolName, JSON.stringify(cleanArgs), ...(rawShot ? ['--screenshot-out-file', rawShot] : [])]

  try {
    const { stdout } = await runExec(daemon.bin, cliArgs, {
      env: cuaEnv(),
      timeout: 30_000,
      maxBuffer: 4 * 1024 * 1024
    })
    let result: unknown
    try {
      result = JSON.parse(stdout)
    } catch {
      result = stdout.trim()
    }
    return { ok: true, tool: toolName, result, ...(rawShot ? { screenshotPath: rawShot } : {}) }
  } catch (e) {
    return { ok: false, tool: toolName, error: e instanceof Error ? e.message.slice(0, 600) : String(e) }
  }
}
