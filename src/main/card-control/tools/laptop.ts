import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'

const none = { type: 'object' as const, properties: {} }
const CACHE_IDS = ['thumbnails', 'npm-cache', 'pip-cache', 'yarn-cache', 'playwright-cache'] as const

/** Live laptop data (health, disk, security posture) and the safe cache clean. */
export function laptopTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'get_host_info', title: 'Which computer is this', tier: 'read',
      description: 'The OS (Linux distro, macOS or Windows), version, CPU architecture, package managers found and which one install hints use, and whether the app runs as admin.',
      input: none, run: () => d.laptop.host()
    },
    {
      name: 'list_toolkit', title: 'List the security and health tools', tier: 'read',
      description: 'Every scanner and health tool for this OS: installed or not, version, which threat categories it covers, the exact install command for this computer, and whether it sends data out. Installing is up to the person.',
      input: { type: 'object', properties: { force: { type: 'boolean' } } }, run: (a) => d.laptop.toolkit(a.force === true)
    },
    {
      name: 'get_laptop_health', title: 'Read laptop health', tier: 'read',
      description: 'Live CPU, memory, swap, temperatures, disks, battery, GPU, busiest programs, failed services and listening ports.',
      input: none, run: () => d.laptop.health()
    },
    {
      name: 'get_laptop_storage', title: 'Read laptop storage', tier: 'read',
      description: 'Disk partitions, biggest folders, Downloads breakdown, git repos and cleanable caches. `force` rescans instead of using the 60 s cache.',
      input: { type: 'object', properties: { force: { type: 'boolean' } } },
      run: (a) => d.laptop.storage(a.force === true)
    },
    {
      name: 'get_laptop_security', title: 'Read laptop security posture', tier: 'read',
      description: 'Firewall, SSH, exposed listening ports, failed services and git repo status.',
      input: none, run: () => d.laptop.security()
    },
    {
      name: 'clean_laptop_cache', title: 'Clean disposable caches', tier: 'act',
      description: 'Clean only the whitelisted, regenerable caches (thumbnails, npm, pip, yarn, Playwright) and report the space freed. Never touches repos or personal files.',
      input: { type: 'object', properties: { targets: { type: 'array', items: { type: 'string' }, maxItems: CACHE_IDS.length } } },
      run: (a) => {
        const targets = Array.isArray(a.targets) ? (a.targets as string[]) : undefined
        const unknown = targets?.filter((t) => !(CACHE_IDS as readonly string[]).includes(t)) ?? []
        if (unknown.length) throw new Error(`Unknown cache ids: ${unknown.join(', ')}. Known: ${CACHE_IDS.join(', ')}`)
        return d.laptop.cleanCaches(targets)
      }
    },
    {
      name: 'analyze_laptop', title: 'AI analysis of storage or security', tier: 'act',
      description: 'Ask the NVIDIA NIM model for a written analysis of the storage or security report (sends that report, without secrets, to the model).',
      input: { type: 'object', properties: { kind: { type: 'string', enum: ['storage', 'security'] } }, required: ['kind'] },
      run: (a) => d.laptop.analyze(a.kind === 'security' ? 'security' : 'storage')
    },
    {
      name: 'get_agent_bridge_status', title: 'Read the agent bridge', tier: 'read',
      description: 'Whether Hermes and OpenClaw are online, connected and have this MCP server registered.',
      input: none, run: (_a, ctx) => d.agents.status(ctx.personId)
    },
    {
      name: 'sync_profile_to_agents', title: 'Sync the profile to agents', tier: 'act',
      description: 'Rewrite ~/.hermes/USER.md and the OpenClaw USER.md from the current card.',
      input: none, run: (_a, ctx) => d.agents.syncProfile(ctx.personId)
    }
  ]
}
