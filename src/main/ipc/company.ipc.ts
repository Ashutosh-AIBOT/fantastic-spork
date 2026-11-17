import { handleInvoke } from './handle'
import type { CompanyStore } from '../company/company-store'
import type { ProfileStore } from '../profiles/profile-store'
import type { Company, CreateCompanyPayload, UpdateCompanyPayload } from '../../shared/company-contract'

export interface CompanyIpcDeps {
  companyStore: CompanyStore
  /** When given, every new company gets its read-only Observer. */
  profileStore?: ProfileStore
}

export const CompanyIpcChannels = {
  LIST: 'company:list',
  GET: 'company:get',
  CREATE: 'company:create',
  UPDATE: 'company:update',
  DELETE: 'company:delete'
} as const

export function registerCompanyIpc(deps: CompanyIpcDeps): void {
  const { companyStore, profileStore } = deps

  handleInvoke<void, Company[]>(CompanyIpcChannels.LIST, async () => {
    return companyStore.listCompanies()
  })

  handleInvoke<{ id: string }, Company | null>(CompanyIpcChannels.GET, async ({ id }) => {
    return companyStore.getCompany(id)
  })

  handleInvoke<CreateCompanyPayload, Company>(CompanyIpcChannels.CREATE, async ({ name }) => {
    const company = await companyStore.createCompany(name)
    await profileStore?.ensureObserver(company.id)
    return company
  })

  handleInvoke<{ id: string; updates: UpdateCompanyPayload }, Company>(
    CompanyIpcChannels.UPDATE,
    async ({ id, updates }) => {
      return companyStore.updateCompany(id, updates)
    }
  )

  handleInvoke<{ id: string }, boolean>(CompanyIpcChannels.DELETE, async ({ id }) => {
    return companyStore.deleteCompany(id)
  })
}
