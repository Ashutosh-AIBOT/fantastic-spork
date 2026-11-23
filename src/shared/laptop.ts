/** What the app can tell about this laptop (read only, nothing leaves it) and about the AI agents installed on it. */
export interface HealthDisk { mount: string; used: number; size: number; pct: number }
export interface HealthProc { pid: number; name: string; cpu: number; mem: number }
export interface HealthTemp { label: string; c: number }
export interface HealthUnit { unit: string; scope: 'system' | 'user' }
export interface HealthContainer { name: string; image: string; status: string }
export interface HealthPort { port: number; process: string }
export interface HealthSnapshot {
  at: number
  host: string
  uptimeSec: number
  cores: number
  load: [number, number, number]
  cpuPct: number | null
  memTotal: number; memUsed: number; swapTotal: number; swapUsed: number
  disks: HealthDisk[]
  temps: HealthTemp[]
  battery: { pct: number; status: string } | null
  gpu: { name: string; util: number; memUsed: number; memTotal: number; temp: number } | null
  top: HealthProc[]
  ports: HealthPort[]
  failed: HealthUnit[]
  containers: HealthContainer[]
  /** Linux tools found on this laptop (name -> where). */
  tools: Array<{ name: string; found: boolean; use: string }>
  /** Plain-language findings, worst first; empty when all is well. */
  notes: Array<{ level: 'bad' | 'warn' | 'ok'; text: string }>
}
export interface DetectedAgent {
  id: string; name: string; about: string
  installed: boolean; running: boolean
  /** Where its own page is, when it has one and it is up. */
  url: string | null
  /** The one fixed command that starts it (null: cannot be started from here). */
  startable: boolean
  version: string
}

/** What the Smart AI card's Dashboard shows: one live reading and the agents found. */
export interface LaptopStatus { health: HealthSnapshot; agents: DetectedAgent[] }
