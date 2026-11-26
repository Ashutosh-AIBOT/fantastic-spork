import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'

const none = { type: 'object' as const, properties: {} }
const repo = { type: 'string' as const, maxLength: 200, description: 'Repo folder name from list_workshop_repos.' }
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

/** Creator-Workshop repo sync (upstream / yami fork), backup-aware cleanup and the 07:00 morning routine. */
export function workshopTools(d: CardControlDeps): CardTool[] {
  return [
    {
      name: 'list_workshop_repos', title: 'List Creator-Workshop repos', tier: 'read',
      description: 'Every Creator-Workshop repo with its sync mode (upstream-track or yami-fork), remotes and status.',
      input: none, run: () => d.workshop.list()
    },
    {
      name: 'discover_upstreams', title: 'Find missing upstream remotes', tier: 'act',
      description: 'Add the missing `upstream` remote of forks using the GitHub CLI login (no tokens in files).',
      input: none, run: () => d.workshop.discover()
    },
    {
      name: 'set_workshop_repo_mode', title: 'Set a repo’s sync mode', tier: 'write',
      description: '"upstream-track" = pull the original repo; "yami-fork" = keep our changes on the yami branch, rebased on upstream and pushed to yamilogic.',
      input: { type: 'object', properties: { repoName: repo, mode: { type: 'string', enum: ['upstream-track', 'yami-fork'] } }, required: ['repoName', 'mode'] },
      run: async (a) => d.workshop.setMode(String(a.repoName), a.mode === 'yami-fork' ? 'yami-fork' : 'upstream-track')
    },
    {
      name: 'sync_workshop_repo', title: 'Sync one repo', tier: 'act',
      description: 'Fetch upstream, scan the incoming code, then fast-forward (or rebase yami and push to yamilogic). Stops with a report on conflicts or findings.',
      input: { type: 'object', properties: { repoName: repo }, required: ['repoName'] },
      run: (a) => d.workshop.sync(String(a.repoName))
    },
    {
      name: 'get_cleanup_plan', title: 'Read the cleanup plan', tier: 'read',
      description: 'Repos that are fully backed up on GitHub (safe to delete locally) and reclaimable caches, with sizes. Nothing is deleted.',
      input: { type: 'object', properties: { force: { type: 'boolean' } } },
      run: (a) => d.workshop.cleanupPlan(a.force === true)
    },
    {
      name: 'execute_cleanup', title: 'Delete approved cleanup items', tier: 'approve',
      description: 'Delete the listed repo paths and cache target ids from get_cleanup_plan.',
      input: { type: 'object', properties: { repoPaths: { type: 'array', items: { type: 'string' }, maxItems: 200 }, targetIds: { type: 'array', items: { type: 'string' }, maxItems: 50 } } },
      run: (a) => {
        const req = { approvedRepoPaths: strings(a.repoPaths), approvedTargetIds: strings(a.targetIds) }
        if (!req.approvedRepoPaths.length && !req.approvedTargetIds.length) throw new Error('Nothing to clean.')
        return d.workshop.cleanupExecute(req)
      }
    },
    {
      name: 'get_morning_report', title: 'Read the morning report', tier: 'read',
      description: 'The latest 07:00 report: repo sync, mini scan and cleanup proposal.',
      input: none, run: async () => d.workshop.morningReport()
    },
    {
      name: 'run_morning_routine', title: 'Run the morning routine now', tier: 'act',
      description: 'Run repo sync + mini scan + read-only cleanup proposal now.',
      input: none, run: () => d.workshop.morningRun()
    },
    {
      name: 'get_morning_timer_status', title: 'Read the 07:00 timer', tier: 'read',
      description: 'Whether the systemd user timer for the morning routine is installed and when it runs next.',
      input: none, run: () => d.workshop.timerStatus()
    }
  ]
}
