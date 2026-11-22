export interface CompanyRow { name: string; about: string; country: string; stage: string }
export interface CompanyDomain { key: string; title: string; about: string; companies: CompanyRow[] }
export const COMPANY_DOMAINS: CompanyDomain[]
