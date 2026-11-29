import { FAMILIES, type ControlView, type ProfileControl } from '../../../shared/scraper-control'
import type { SyncReport, SyncSettings, SyncView } from '../../../shared/github-sync'
import type { CardControlDeps } from '../deps'
import type { CardTool } from '../types'

const needC = (d: CardControlDeps): NonNullable<CardControlDeps['scraperControl']> => { if (!d.scraperControl) throw new Error('The Scraper Controller is not ready yet.'); return d.scraperControl }
const needS = (d: CardControlDeps): NonNullable<CardControlDeps['sync']> => { if (!d.sync) throw new Error('The GitHub sync is not ready yet.'); return d.sync }
const FAMILY_IDS = FAMILIES.map((f) => f.id)

/**
 * What the owner can switch, for agents over MCP. Switching a family on or changing choices is `write`; anything that changes which other
 * profile's scrapers an agent may read, or what leaves the laptop (turning the GitHub sync on, approving a repo, changing an account or what is sent),
 * is `approve`: it waits for the owner's click in the card. No tool returns a token or a key.
 */
export function scraperTools(d: CardControlDeps): CardTool[] {
  return [
    { name: 'scraper_control_get', title: 'Scraper Controller settings', tier: 'read',
      description: `Which families of scrapers (${FAMILY_IDS.join(', ')}) this profile has switched on, with how many sites can be read and how many are switched on, who it may read from (grants), the learning times, and the job choices.`,
      input: { type: 'object', properties: {} }, run: async (_a, ctx): Promise<ControlView> => needC(d).view(ctx.personId) },
    { name: 'scraper_control_set', title: 'Switch scraper families, learning times, more job sites', tier: 'write',
      description: 'Change the families switched on ({families:{leads:true}}), the learning times and token budget ({learning:{times:["08:00"],tokenBudget:20000}}), or moreJobSites (also read the ~480 never-read job sites, off by default). Leads, events and companies sites are then switched on in the scrapers 50 at a time. To change which other profiles you may read from use scraper_control_grant (needs approval).',
      input: { type: 'object', properties: { families: { type: 'object' }, learning: { type: 'object' }, moreJobSites: { type: 'boolean' } } },
      run: async (a, ctx): Promise<ProfileControl> => needC(d).set(ctx.personId, { ...(a.families ? { families: a.families } : {}), ...(a.learning ? { learning: a.learning } : {}), ...(typeof a.moreJobSites === 'boolean' ? { moreJobSites: a.moreJobSites } : {}) }) },
    { name: 'scraper_control_grant', title: 'Allow reading another profile\'s scrapers', tier: 'approve',
      description: 'Set which other profiles\' switched-on scrapers this profile\'s agents may read, check and keep (what matters to this profile\'s goals only). `grants` is the full list of profile ids; [] stops it. Needs the owner\'s approval.',
      input: { type: 'object', required: ['grants'], properties: { grants: { type: 'array', items: { type: 'string' }, maxItems: 10 } } },
      run: async (a, ctx): Promise<{ grants: string[] }> => ({ grants: needC(d).set(ctx.personId, { grants: a.grants }).grants }) },
    { name: 'job_prefs_get', title: 'Job choices', tier: 'read', description: 'The job choices of this profile: roles, minimum and maximum years of experience, remote only, places, words to skip.', input: { type: 'object', properties: {} }, run: async (_a, ctx) => needC(d).get(ctx.personId).jobs },
    { name: 'job_prefs_set', title: 'Change job choices', tier: 'write',
      description: 'Change the job choices (only the fields you pass change): roles (names from the roles list), minYears, maxYears, remoteOnly, skipWords, places. Best jobs then shows only matching jobs and says how many were hidden.',
      input: { type: 'object', properties: { roles: { type: 'array', items: { type: 'string' }, maxItems: 200 }, minYears: { type: 'integer', minimum: 0, maximum: 40 }, maxYears: { type: 'integer', minimum: 0, maximum: 40 }, remoteOnly: { type: 'boolean' }, skipWords: { type: 'array', items: { type: 'string' }, maxItems: 50 }, places: { type: 'array', items: { type: 'string' }, maxItems: 30 } } },
      run: async (a, ctx) => { const { roles, minYears, maxYears, remoteOnly, skipWords, places } = a as Record<string, unknown>; return needC(d).set(ctx.personId, { jobs: { roles, minYears, maxYears, remoteOnly, skipWords, places } }).jobs } },
    { name: 'sync_status', title: 'GitHub sync and cleaning status', tier: 'read',
      description: 'Whether the daily GitHub sync is on, which repo is on which account and whether the owner approved it, how many files were pushed, how many wait in the outbox, and the latest daily reports (pushed, waiting with the reason, local days cleaned, errors).',
      input: { type: 'object', properties: {} }, run: async (): Promise<SyncView> => needS(d).state() },
    { name: 'sync_run', title: 'Run the sync and cleaning now', tier: 'act',
      description: 'Push what is old enough (2 days; 7 for things matching the goals), check each file arrived, then clean the local raw data of those days: the same run that happens once a day. Does nothing when the sync is off or a repo is not approved (the report says so). Local data is removed only after a file was read back from GitHub.',
      input: { type: 'object', properties: {} }, run: async (): Promise<SyncReport> => needS(d).run() },
    { name: 'sync_settings', title: 'Change what is sent to GitHub', tier: 'approve',
      description: 'Turn the daily sync on or off, approve a repo, change the account or repo name of a repo, how each kind is sent (plain, encrypted, off), the daily time, or cleaning of the scrapers\' old day files. Needs the owner\'s approval because it changes what leaves the laptop. Repos: public, jobs, private, research.',
      input: { type: 'object', properties: { enabled: { type: 'boolean' }, accounts: { type: 'object' }, repos: { type: 'object' }, approved: { type: 'object' }, mode: { type: 'object' }, pushTime: { type: 'string', maxLength: 5 }, cleanScraperHistory: { type: 'boolean' } } },
      run: async (a): Promise<SyncSettings> => needS(d).setSettings(a) }
  ]
}
