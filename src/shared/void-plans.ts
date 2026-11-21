/** The workspaces every Voids Plans starts with: one for each way to make money, numbered 01, 02, ... in this order. They belong to Voids Plans only (ids start with `vp-`), can be renamed, but not deleted. */
const BASE: ReadonlyArray<{ id: string; name: string; way: string }> = [
  { id: 'vp-co-content', name: 'ContentCreationWorkspace', way: 'Content creation' },
  { id: 'vp-co-freelancer', name: 'FreelancerWorkspace', way: 'Freelancer' },
  { id: 'vp-co-trading', name: 'TradingWorkspace', way: 'Trader' },
  { id: 'vp-co-social', name: 'SocialMediaWorkspace', way: 'Social media' },
  { id: 'vp-co-business', name: 'BusinessWorkspace', way: 'Business' },
  { id: 'vp-co-job', name: 'CompanyWorkerWorkspace', way: 'Company worker' },
  { id: 'vp-co-gaming', name: 'GamingWorkspace', way: 'Gaming' },
  { id: 'vp-co-development', name: 'DevelopmentWorkspace', way: 'Software and game development' }
]
/** The workspace names with their number: "01 · ContentCreationWorkspace". */
export const VOID_PLANS_WORKSPACES: ReadonlyArray<{ id: string; no: string; name: string; plainName: string; way: string }> = BASE.map((w, i) => { const no = String(i + 1).padStart(2, '0'); return { ...w, no, plainName: w.name, name: `${no} \u00b7 ${w.name}` } })
/** The companies Voids Plans starts with in its My Companies space (Thiago's Company01). The id is `vp-` (Voids Plans) then `mc-` (My Companies); they can be renamed, not deleted. */
export const VOID_PLANS_COMPANIES: ReadonlyArray<{ id: string; name: string }> = [{ id: 'vp-mc-co-company01', name: 'Company01' }]
export const isFixedVoidPlansWorkspace = (id: unknown): boolean => VOID_PLANS_WORKSPACES.some((w) => w.id === id) || VOID_PLANS_COMPANIES.some((c) => c.id === id)
