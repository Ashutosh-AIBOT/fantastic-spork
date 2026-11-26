import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'

const none = { type: 'object' as const, properties: {} }
const path = { type: 'string' as const, maxLength: 1000, description: 'Folder to scan; the scanner’s default when left out.' }
const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)

/** Malware scanning, threat categories, IOC feeds, infected-branch triage and the Docker sandbox. */
export function securityTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'run_malware_scan', title: 'Run a malware scan', tier: 'act',
      description: 'Run the scanner: "mini" (fast daily sweep, defaults to ~/Downloads), "targeted" (L2 when something is wrong) or "full" (whole laptop, long). Read-only; never deletes.',
      input: { type: 'object', properties: { mode: { type: 'string', enum: ['mini', 'targeted', 'full'] }, targetPath: path }, required: ['mode'] },
      run: (a) => d.security.scan({ mode: a.mode as 'mini' | 'targeted' | 'full', ...(str(a.targetPath) ? { targetPath: str(a.targetPath) } : {}) })
    },
    {
      name: 'list_malware_categories', title: 'List threat categories', tier: 'read',
      description: 'The malware taxonomy with threat levels and which tools of each category are installed.',
      input: none, run: () => d.security.categories()
    },
    {
      name: 'run_category_scan', title: 'Scan one threat category', tier: 'act',
      description: 'Run the checks of one category (id from list_malware_categories). Read-only.',
      input: { type: 'object', properties: { categoryId: { type: 'string', maxLength: 60 }, targetPath: path }, required: ['categoryId'] },
      run: (a) => d.security.categoryScan({ categoryId: String(a.categoryId), ...(str(a.targetPath) ? { targetPath: str(a.targetPath) } : {}) })
    },
    {
      name: 'run_security_agent_tool', title: 'Run a diagnostic tool', tier: 'act',
      description: 'Run one read-only diagnostic (e.g. inspect_network_socket, inspect_persistence_unit, run_secret_audit) on an optional path.',
      input: { type: 'object', properties: { tool: { type: 'string', maxLength: 60 }, targetPath: path }, required: ['tool'] },
      run: (a) => {
        if (!d.security.agentToolNames.includes(String(a.tool))) throw new Error(`Unknown diagnostic. Known: ${d.security.agentToolNames.join(', ')}`)
        return d.security.agentTool(String(a.tool), str(a.targetPath))
      }
    },
    {
      name: 'update_ioc_feeds', title: 'Update threat-intel feeds', tier: 'act',
      description: 'Download the free abuse.ch indicator feeds the scanner uses.',
      input: none, run: () => d.security.iocUpdate()
    },
    {
      name: 'inspect_infected_branches', title: 'Triage infected git branches', tier: 'read',
      description: 'Which local repos still have branches carrying known malware, with recommended cleanup commands (nothing is changed).',
      input: none, run: () => d.security.infectedBranches()
    },
    {
      name: 'list_sandbox', title: 'List sandboxed repos', tier: 'read',
      description: 'Repos tested in the isolated Docker sandbox and their status.',
      input: none, run: async () => d.security.sandboxList()
    },
    {
      name: 'sandbox_test_repo', title: 'Test a GitHub repo in the sandbox', tier: 'act',
      description: 'Clone a GitHub repo into quarantine, scan it, and run it in a locked-down container (no network, no capabilities, read-only). Nothing reaches the host.',
      input: { type: 'object', properties: { repoUrl: { type: 'string', maxLength: 500 }, command: { type: 'array', items: { type: 'string' }, maxItems: 20 } }, required: ['repoUrl'] },
      run: (a) => {
        const url = String(a.repoUrl)
        if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+(\.git)?\/?$/.test(url)) throw new Error('Only https://github.com/<owner>/<repo> URLs can be sandboxed.')
        return d.security.sandboxRun({ repoUrl: url, ...(Array.isArray(a.command) ? { command: a.command as string[] } : {}) })
      }
    },
    {
      name: 'promote_sandbox_item', title: 'Promote a sandboxed repo', tier: 'approve',
      description: 'Move a repo that passed the sandbox into Creator-Workshop so it can run on the host.',
      input: { type: 'object', properties: { id: { type: 'string', maxLength: 200 } }, required: ['id'] },
      run: async (a) => d.security.sandboxPromote(String(a.id))
    },
    {
      name: 'discard_sandbox_item', title: 'Discard a sandboxed repo', tier: 'approve',
      description: 'Delete a repo from quarantine.',
      input: { type: 'object', properties: { id: { type: 'string', maxLength: 200 } }, required: ['id'] },
      run: async (a) => d.security.sandboxDiscard(String(a.id))
    }
  ]
}
