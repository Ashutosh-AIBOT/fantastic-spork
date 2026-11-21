/** The workspaces every Voids Plans starts with: one for each way to make money, numbered 01, 02, ... in this order. They belong to Voids Plans only (ids start with `vp-`), can be renamed, but not deleted. */
const BASE: ReadonlyArray<{ id: string; name: string; way: string; short: string }> = [
  { id: 'vp-co-content', short: 'Content', name: 'ContentCreationWorkspace', way: 'Content creation' },
  { id: 'vp-co-freelancer', short: 'Freelancer', name: 'FreelancerWorkspace', way: 'Freelancer' },
  { id: 'vp-co-trading', short: 'Trading', name: 'TradingWorkspace', way: 'Trader' },
  { id: 'vp-co-social', short: 'Social', name: 'SocialMediaWorkspace', way: 'Social media' },
  { id: 'vp-co-business', short: 'Business', name: 'BusinessWorkspace', way: 'Business' },
  { id: 'vp-co-job', short: 'Job', name: 'CompanyWorkerWorkspace', way: 'Company worker' },
  { id: 'vp-co-gaming', short: 'Gaming', name: 'GamingWorkspace', way: 'Gaming' },
  { id: 'vp-co-development', short: 'Dev', name: 'DevelopmentWorkspace', way: 'Software and game development' }
]
/** The workspace names with their number: "01 · ContentCreationWorkspace". */
export const VOID_PLANS_WORKSPACES: ReadonlyArray<{ id: string; no: string; name: string; plainName: string; way: string }> = BASE.map((w, i) => { const no = String(i + 1).padStart(2, '0'); return { ...w, no, plainName: w.name, name: `${no} \u00b7 ${w.name}` } })
/** The companies Voids Plans starts with in its My Companies space (Thiago's Company01). The id is `vp-` (Voids Plans) then `mc-` (My Companies); they can be renamed, not deleted. */
export const VOID_PLANS_COMPANIES: ReadonlyArray<{ id: string; name: string }> = [{ id: 'vp-mc-co-company01', name: 'Company01' }]
export const isFixedVoidPlansWorkspace = (id: unknown): boolean => VOID_PLANS_WORKSPACES.some((w) => w.id === id) || VOID_PLANS_COMPANIES.some((c) => c.id === id)

/** Five profiles in each workspace, named only for now (no email, no Google login: that is added later from the Profiles Hub, Sign in with Google). Ids are `vp-pr-<workspace>-<n>`. Individual profiles: they show in the hub, not in the sidebar. */
export const PROFILES_PER_WORKSPACE = 5
export interface VoidPlansProfile { id: string; companyId: string; name: string }
export const VOID_PLANS_PROFILES: ReadonlyArray<VoidPlansProfile> = BASE.flatMap((w) => Array.from({ length: PROFILES_PER_WORKSPACE }, (_, i) => ({ id: `vp-pr-${w.id.slice('vp-co-'.length)}-${i + 1}`, companyId: w.id, name: `${w.short} Profile ${String(i + 1).padStart(2, '0')}` })))

/** The cards to start with: in the Freelancer workspace 1 freelancer card in each of the first 2 profiles; in the Content Creation workspace 2 content creation cards in each of the first 2 profiles. Names only; more are added later. */
export interface VoidPlansCard { id: string; companyId: string; profileId: string; name: string; cardType: 'freelance' | 'content_creation' }
const cardsFor = (company: string, perProfile: number, cardType: VoidPlansCard['cardType'], label: string): VoidPlansCard[] => {
  const profiles = VOID_PLANS_PROFILES.filter((p) => p.companyId === company).slice(0, 2)
  return profiles.flatMap((p, pi) => Array.from({ length: perProfile }, (_, ci) => { const n = pi * perProfile + ci + 1; return { id: `vp-card-${company.slice('vp-co-'.length)}-${n}`, companyId: company, profileId: p.id, name: `${label} Card ${String(n).padStart(2, '0')}`, cardType } }))
}
export const VOID_PLANS_CARDS: ReadonlyArray<VoidPlansCard> = [...cardsFor('vp-co-freelancer', 1, 'freelance', 'Freelancer'), ...cardsFor('vp-co-content', 2, 'content_creation', 'Content')]
export const isFixedVoidPlansProfile = (id: unknown): boolean => VOID_PLANS_PROFILES.some((p) => p.id === id)
export const isFixedVoidPlansCard = (id: unknown): boolean => VOID_PLANS_CARDS.some((c) => c.id === id)
