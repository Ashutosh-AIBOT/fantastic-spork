/** The workspaces every Voids Plans starts with: one for each way to make money. They belong to Voids Plans only (ids start with `vp-`), can be renamed, but not deleted. */
export const VOID_PLANS_WORKSPACES: ReadonlyArray<{ id: string; name: string; way: string }> = [
  { id: 'vp-co-content', name: 'ContentCreationWorkspace', way: 'Content creation' },
  { id: 'vp-co-freelancer', name: 'FreelancerWorkspace', way: 'Freelancer' },
  { id: 'vp-co-trading', name: 'TradingWorkspace', way: 'Trader' },
  { id: 'vp-co-social', name: 'SocialMediaWorkspace', way: 'Social media' },
  { id: 'vp-co-business', name: 'BusinessWorkspace', way: 'Business' },
  { id: 'vp-co-job', name: 'CompanyWorkerWorkspace', way: 'Company worker' },
  { id: 'vp-co-gaming', name: 'GamingWorkspace', way: 'Gaming' },
  { id: 'vp-co-development', name: 'DevelopmentWorkspace', way: 'Software and game development' }
]
export const isFixedVoidPlansWorkspace = (id: unknown): boolean => VOID_PLANS_WORKSPACES.some((w) => w.id === id)
