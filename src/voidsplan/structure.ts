/** What every person of Voids Plans has, the same for all: 8 numbered workspaces (one for each way to earn), 5 named profiles in each, a few starter cards, and one company (Company01) in My Companies. Each person gets their own copy with their own ids, so nobody sees another person's workspaces, profiles or cards.
 *  Ids: workspace `vp-<person>-co-<way>`, profile `vp-<person>-pr-<way>-<n>`, card `vp-<person>-card-<way>-<n>`, company `vp-mc-<person>-co-company01` (`vp-` = Voids Plans, `mc-` = My Companies). */
const WAYS: ReadonlyArray<{ key: string; name: string; way: string; short: string }> = [
  { key: 'content', short: 'Content', name: 'ContentCreationWorkspace', way: 'Content creation' },
  { key: 'freelancer', short: 'Freelancer', name: 'FreelancerWorkspace', way: 'Freelancer' },
  { key: 'trading', short: 'Trading', name: 'TradingWorkspace', way: 'Trader' },
  { key: 'social', short: 'Social', name: 'SocialMediaWorkspace', way: 'Social media' },
  { key: 'business', short: 'Business', name: 'BusinessWorkspace', way: 'Business' },
  { key: 'job', short: 'Job', name: 'CompanyWorkerWorkspace', way: 'Company worker' },
  { key: 'gaming', short: 'Gaming', name: 'GamingWorkspace', way: 'Gaming' },
  { key: 'development', short: 'Dev', name: 'DevelopmentWorkspace', way: 'Software and game development' }
]
export const PROFILES_PER_WORKSPACE = 5

export interface VoidPlansWorkspace { id: string; no: string; name: string; plainName: string; way: string }
export interface VoidPlansProfile { id: string; companyId: string; name: string }
export interface VoidPlansCard { id: string; companyId: string; profileId: string; name: string; cardType: 'freelance' | 'content_creation' | 'smart_ai' }

const two = (n: number): string => String(n).padStart(2, '0')
export const workspacesOf = (slug: string): VoidPlansWorkspace[] => WAYS.map((w, i) => ({ id: `vp-${slug}-co-${w.key}`, no: two(i + 1), name: `${two(i + 1)} · ${w.name}`, plainName: w.name, way: w.way }))
export const companiesOf = (slug: string): Array<{ id: string; name: string }> => [{ id: `vp-mc-${slug}-co-company01`, name: 'Company01' }]
/** Named only (no email, no Google login: that is added later from the Profiles Hub). The name has the person's first name in it: two profiles never share a name, because profiles with the same name are treated as duplicates. */
export const profilesOf = (slug: string, first: string): VoidPlansProfile[] => WAYS.flatMap((w) => Array.from({ length: PROFILES_PER_WORKSPACE }, (_, i) => ({ id: `vp-${slug}-pr-${w.key}-${i + 1}`, companyId: `vp-${slug}-co-${w.key}`, name: `${first} · ${w.short} Profile ${two(i + 1)}` })))
/** The Freelancer workspace has 1 freelancer card in each of its first 2 profiles; the Content Creation workspace has 2 content creation cards in each of its first 2 profiles; and each person has one special Profile Home card (not listed in Working Space: it opens from the person's Home). */
/** The person's Profile Home card: kept in their first Content Creation profile, never listed in Working Space (it shows only when opened from Home). */
export const profileHomeCard = (slug: string): VoidPlansCard => ({ id: `vp-${slug}-card-profilehome`, companyId: `vp-${slug}-co-content`, profileId: `vp-${slug}-pr-content-1`, name: 'Profile Home', cardType: 'smart_ai' })
export function cardsOf(slug: string): VoidPlansCard[] {
  const make = (key: string, per: number, cardType: VoidPlansCard['cardType'], label: string, profiles = [1, 2]): VoidPlansCard[] => profiles.flatMap((p) => Array.from({ length: per }, (_, c) => { const n = (p - 1) * per + c + 1; return { id: `vp-${slug}-card-${key}-${n}`, companyId: `vp-${slug}-co-${key}`, profileId: `vp-${slug}-pr-${key}-${p}`, name: `${label} Card ${two(n)}`, cardType } }))
  return [...make('freelancer', 1, 'freelance', 'Freelancer'), ...make('content', 2, 'content_creation', 'Content'), profileHomeCard(slug)]
}

/** System-Controlled in Void Plans: the "Ashutosh Clones" workspace holding all 7 clone profiles with their own Profile Home & starter cards. */
export const ASHUTOSH_CLONES_WORKSPACE: VoidPlansWorkspace = {
  id: 'vp-system-co-ashutosh-clones',
  no: '01',
  name: '01 · Ashutosh Clones',
  plainName: 'Ashutosh Clones',
  way: 'Clones'
}

export function ashutoshClonesProfiles(people: ReadonlyArray<{ slug: string; name: string }>): VoidPlansProfile[] {
  return people.map((p) => ({
    id: `vp-system-pr-clone-${p.slug}`,
    companyId: ASHUTOSH_CLONES_WORKSPACE.id,
    name: p.name
  }))
}

export function ashutoshClonesCards(people: ReadonlyArray<{ slug: string; name: string }>): VoidPlansCard[] {
  return people.flatMap((p) => {
    const profileId = `vp-system-pr-clone-${p.slug}`
    return [
      { id: `profile-home-${profileId}`, companyId: ASHUTOSH_CLONES_WORKSPACE.id, profileId, name: 'Profile Home', cardType: 'smart_ai' },
      { id: `vp-system-card-clone-${p.slug}-content-1`, companyId: ASHUTOSH_CLONES_WORKSPACE.id, profileId, name: 'Content Card 01', cardType: 'content_creation' },
      { id: `vp-system-card-clone-${p.slug}-freelance-1`, companyId: ASHUTOSH_CLONES_WORKSPACE.id, profileId, name: 'Freelancer Card 01', cardType: 'freelance' }
    ]
  })
}
