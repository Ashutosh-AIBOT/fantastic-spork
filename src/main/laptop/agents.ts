import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import type { DetectedAgent } from '../../shared/laptop'
import { onPath, out, parsePorts } from './health'
import { ensureCosmicHermesProfile, hermesEnv, probeHermesHealth } from './hermes-profile'

interface Cmd { cmd: string; args: string[]; cwd?: string }
interface Known { id: string; name: string; about: string; bins: string[]; dirs?: string[]; port: number; proc?: RegExp; versionArgs?: string[]; start?: Cmd; stop?: Cmd }
/** The agents of the Smart AI card: Hermes, OpenClaw and Paperclip. Only a `start` listed here can be started from the app (always that command, never anything typed in). */
export const KNOWN: readonly Known[] = [
  { id: 'hermes', name: 'Hermes', about: 'Hermes Agent: tool-calling assistant with its own dashboard.', bins: ['hermes'], dirs: ['.hermes'], port: 9119, proc: /hermes/, versionArgs: ['--version'], start: { cmd: 'hermes', args: ['dashboard', '--no-open'] }, stop: { cmd: 'hermes', args: ['dashboard', '--stop'] } },
  { id: 'openclaw', name: 'OpenClaw', about: 'OpenClaw gateway and control page.', bins: ['openclaw'], port: 18789, versionArgs: ['--version'], start: { cmd: 'systemctl', args: ['--user', 'start', 'openclaw-gateway'] }, stop: { cmd: 'systemctl', args: ['--user', 'stop', 'openclaw-gateway'] } },
  { id: 'paperclip', name: 'Paperclip', about: 'Paperclip: the company of AI agents, with its own control page.', bins: [], dirs: ['Desktop/Creator-Workshop/paperclip'], port: 3100, start: { cmd: 'pnpm', args: ['dev'], cwd: `${homedir()}/Desktop/Creator-Workshop/paperclip` } }
]
const home = homedir()

/** Which of the known agents are installed here and which are running now. A reading only; nothing is started. */
export async function detectAgents(): Promise<DetectedAgent[]> {
  const ss = await out('ss', ['-ltnpH'])
  const ports = new Set(parsePorts(ss).map((p) => p.port))
  return Promise.all(KNOWN.map(async (k) => {
    const installed = (await Promise.all(k.bins.map(onPath))).some(Boolean) || (k.dirs ?? []).some((d) => existsSync(`${home}/${d}`))
    let running = ports.has(k.port)
    if (k.id === 'hermes' && installed && !running) {
      ensureCosmicHermesProfile()
      const probe = await probeHermesHealth(ports, { checkAcp: async () => false })
      running = probe.port9119 || probe.gatewayRunning
    }
    const env = k.id === 'hermes' ? hermesEnv() : undefined
    const version = installed && k.versionArgs && k.bins[0] ? (await out(k.bins[0], k.versionArgs, 5000, env)).split('\n')[0]!.slice(0, 80) : ''
    return { id: k.id, name: k.name, about: k.about, installed, running, url: ports.has(k.port) ? `http://127.0.0.1:${k.port}/` : null, startable: !!k.start && installed, version }
  }))
}

/** Starts or stops one known agent with its one fixed command. Returns a plain sentence. */
export async function setAgent(id: string, on: boolean): Promise<string> {
  const k = KNOWN.find((x) => x.id === id); const c = on ? k?.start : k?.stop
  if (!k || !c) return `${k?.name ?? id} cannot be ${on ? 'started' : 'stopped'} from here.`
  const env = k.id === 'hermes' ? (ensureCosmicHermesProfile(), hermesEnv()) : undefined
  if (on) { spawn(c.cmd, c.args, { detached: true, stdio: 'ignore', ...(c.cwd ? { cwd: c.cwd } : {}), ...(env ? { env } : {}) }).unref(); return `${k.name} is starting.` }
  await out(c.cmd, c.args, 8000, env); return `${k.name} was asked to stop.`
}
