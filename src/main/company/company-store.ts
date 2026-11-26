import { randomUUID } from 'crypto'
import { existsSync, promises as fs } from 'fs'
import { join } from 'path'
import { app } from 'electron'
import { atomicWriteFile } from '../storage/atomic-write'
import { CompanySqliteStore } from '../storage/company-sqlite-store'
import { createFromLevelBase } from '../../shared/card-levels'
import { migrateCardLevelRecord, stampKnownLevel } from '../../shared/card-level-migrate'
import type { Company, UpdateCompanyPayload } from '../../shared/company-contract'

export interface CompanyStoreOptions {
  baseDir?: string
  filePath?: string
  sqliteStore?: CompanySqliteStore
}

interface CompaniesFile {
  companies: Company[]
  updatedAt: string
}

export class CompanyStore {
  private readonly baseDir: string
  private readonly filePath: string
  private cache: Company[] | null = null
  public readonly sqliteStore: CompanySqliteStore

  constructor(options: CompanyStoreOptions = {}) {
    if (options.baseDir) {
      this.baseDir = options.baseDir
      this.filePath = options.filePath || join(this.baseDir, 'companies.json')
    } else if (options.filePath) {
      this.filePath = options.filePath
      this.baseDir = join(this.filePath, '..')
    } else {
      const userData = app?.getPath ? app.getPath('userData') : join(process.env.HOME || '.', '.config', 'cosmic-dashboard')
      this.baseDir = userData
      this.filePath = join(this.baseDir, 'companies.json')
    }
    const candidate = join(this.baseDir, 'dashboard', 'cosmic-cards.db')
    const dbPath = this.filePath === ':memory:' ? ':memory:' : (existsSync(candidate) || existsSync(join(this.baseDir, 'dashboard')) ? candidate : join(this.baseDir, 'cosmic-cards.db'))
    this.sqliteStore = options.sqliteStore ?? new CompanySqliteStore(dbPath)
  }

  private loading: Promise<Company[]> | null = null

  /** Reads the file once even when several callers ask at the same time at start (two reads could finish after a save and bring back an old list). */
  protected async load(): Promise<Company[]> {
    if (this.cache) return this.cache
    this.loading ??= (async () => {
      try {
        const raw = await fs.readFile(this.filePath, 'utf-8')
        const data = JSON.parse(raw) as CompaniesFile
        this.cache = (Array.isArray(data.companies) ? data.companies : []).map((c) => migrateCardLevelRecord(c as unknown as Record<string, unknown>, 'L9') as unknown as Company)
      } catch {
        this.cache = this.sqliteStore.listCompanies().map((c) => migrateCardLevelRecord(c as unknown as Record<string, unknown>, 'L9') as unknown as Company)
      }
      return this.cache
    })().finally(() => { this.loading = null })
    return this.loading
  }

  protected async save(input: Company[]): Promise<void> {
    const companies = input.map((c) => stampKnownLevel(c, 'L9'))
    this.cache = companies
    this.sqliteStore.upsertCompaniesBatch(companies)
    const payload: CompaniesFile = {
      companies,
      updatedAt: new Date().toISOString()
    }
    await atomicWriteFile(this.filePath, JSON.stringify(payload, null, 2))
  }

  async listCompanies(): Promise<Company[]> {
    return this.load()
  }

  async getCompany(id: string): Promise<Company | null> {
    const fromDb = this.sqliteStore.getCompany(id)
    if (fromDb) return fromDb
    const list = await this.load()
    return list.find((c) => c.id === id) || null
  }

  /** The id of a new workspace (a subclass can mark where it was made). */
  protected newCompanyId(): string { return randomUUID() }

  async createCompany(name: string): Promise<Company> {
    const trimmed = name?.trim()
    if (!trimmed) {
      throw new Error('Working Space name is required')
    }

    const companies = await this.load()
    const now = new Date().toISOString()
    const companyId = this.newCompanyId()
    const base = createFromLevelBase('L9', { id: companyId, name: trimmed })

    const newCompany: Company = {
      id: companyId,
      level: 'L9',
      baseId: base.inheritsFrom,
      customFields: base.customFields,
      name: trimmed,
      createdAt: now,
      updatedAt: now,
      globalSettings: {
        observabilityConfig: {
          retentionDays: 30,
          enabled: true
        }
      }
    }

    // Auto-scaffold isolated company workspace directory
    const companyDir = join(this.baseDir, 'companies', companyId)
    await fs.mkdir(companyDir, { recursive: true })

    companies.push(newCompany)
    await this.save(companies)
    return newCompany
  }

  async updateCompany(id: string, updates: UpdateCompanyPayload): Promise<Company> {
    const companies = await this.load()
    const idx = companies.findIndex((c) => c.id === id)
    if (idx === -1) {
      throw new Error(`Working Space ${id} not found`)
    }

    const target = companies[idx]
    const updated: Company = {
      ...target,
      ...(updates.name ? { name: updates.name.trim() } : {}),
      ...(updates.defaultProfileId ? { defaultProfileId: updates.defaultProfileId } : {}),
      ...(updates.globalSettings
        ? {
            globalSettings: {
              ...target.globalSettings,
              ...updates.globalSettings
            }
          }
        : {}),
      updatedAt: new Date().toISOString()
    }

    companies[idx] = updated
    await this.save(companies)
    return updated
  }

  async deleteCompany(id: string): Promise<boolean> {
    const companies = await this.load()
    const filtered = companies.filter((c) => c.id !== id)
    if (filtered.length === companies.length) {
      return false
    }

    await this.save(filtered)
    this.sqliteStore.deleteCompany(id)
    // Clean up isolated company folder safely
    try {
      const companyDir = join(this.baseDir, 'companies', id)
      await fs.rm(companyDir, { recursive: true, force: true })
    } catch {
      // ignore directory cleanup error
    }
    return true
  }
}
