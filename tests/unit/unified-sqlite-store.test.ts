import { describe, expect, it } from 'vitest'
import { DatabaseSync } from 'node:sqlite'
import { ProfileSqliteStore } from '../../src/main/storage/profile-sqlite-store'
import { CompanySqliteStore } from '../../src/main/storage/company-sqlite-store'
import { LogSqliteStore } from '../../src/main/storage/log-sqlite-store'

describe('Unified SQLite Store System', () => {
  it('ProfileSqliteStore auto-heals and seeds all 1,821 profiles on empty database', () => {
    const store = new ProfileSqliteStore(':memory:', { autoSeed: true })
    expect(store.count()).toBe(1821)

    const profile = store.getProfile('vp-ashutosh-pr-content-1')
    expect(profile).toBeDefined()
    expect(profile?.companyId).toBe('vp-ashutosh-co-content')

    // Upsert a test profile
    const testProfile = {
      ...profile!,
      id: 'test-custom-profile-001',
      displayName: 'Test Custom Profile'
    }
    store.upsertProfile(testProfile)
    expect(store.count()).toBe(1822)
    expect(store.getProfile('test-custom-profile-001')?.displayName).toBe('Test Custom Profile')

    // Delete test profile
    store.deleteProfile('test-custom-profile-001')
    expect(store.count()).toBe(1821)
    expect(store.getProfile('test-custom-profile-001')).toBeNull()

    store.close()
  })

  it('CompanySqliteStore auto-heals and seeds all 171 companies on empty database', () => {
    const store = new CompanySqliteStore(':memory:', { autoSeed: true })
    expect(store.count()).toBe(171)

    const company = store.getCompany('vp-ashutosh-co-content')
    expect(company).toBeDefined()
    expect(company?.name).toBe('01 · ContentCreationWorkspace')

    // Add and delete company
    store.upsertCompany({
      id: 'co-test-01',
      name: 'Test New Workspace',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    })
    expect(store.count()).toBe(172)
    expect(store.getCompany('co-test-01')?.name).toBe('Test New Workspace')

    store.deleteCompany('co-test-01')
    expect(store.count()).toBe(171)
    expect(store.getCompany('co-test-01')).toBeNull()

    store.close()
  })

  it('LogSqliteStore records and queries card run logs, tab activity, and system logs', () => {
    const store = new LogSqliteStore(':memory:')

    // Card run logs
    store.appendCardRunLog({
      runId: 'run-001',
      ts: new Date().toISOString(),
      startedAt: new Date().toISOString(),
      trigger: 'scheduled',
      projectId: 'proj-mwtainb4-9vl0',
      projectName: 'Ashutosh-Freelancer-card01',
      sourceId: 'src-slack',
      sourceKind: 'token',
      platform: 'slack' as any,
      engineMode: 'direct_api',
      workspaceId: 'T123',
      workspaceName: 'Acme',
      channelsRead: 5,
      messagesRead: 42,
      newMessages: 3,
      durationMs: 1250,
      status: 'success',
      channels: [],
      snippets: [],
      people: [],
      window: { startTs: '', endTs: '', backfillHours: 6 },
      filters: { includeKinds: ['public'] },
      llmCalls: 0
    })

    expect(store.cardLogsCount()).toBe(1)
    const logs = store.queryCardRunLogs('proj-mwtainb4-9vl0')
    expect(logs.length).toBe(1)
    expect(logs[0].newMessages).toBe(3)
    expect(logs[0].durationMs).toBe(1250)

    // Tab activity logs
    store.appendTabActivity({
      profileId: 'prof-01',
      projectId: 'proj-mwtainb4-9vl0',
      linkId: 'link-01',
      url: 'https://app.slack.com',
      action: 'open',
      durationMs: 350
    })

    expect(store.tabLogsCount()).toBe(1)
    const tabLogs = store.queryTabActivity({ profileId: 'prof-01' })
    expect(tabLogs.length).toBe(1)
    expect(tabLogs[0].url).toBe('https://app.slack.com')
    expect(tabLogs[0].action).toBe('open')

    // System logs & retention
    store.appendSystemLog({
      id: 'log-1',
      level: 'info',
      category: 'system',
      message: 'system startup completed',
      ts: new Date().toISOString()
    })
    store.appendSystemLog({
      id: 'log-2',
      level: 'error',
      category: 'schedule',
      message: 'slack sync timeout',
      ts: new Date().toISOString()
    })

    expect(store.systemLogsCount()).toBe(2)
    const errorLogs = store.querySystemLogs({ level: 'error' })
    expect(errorLogs.length).toBe(1)
    expect(errorLogs[0].message).toBe('slack sync timeout')

    store.close()
  })

  it('all stores seamlessly operate over a shared DatabaseSync connection', () => {
    const sharedDb = new DatabaseSync(':memory:')
    const profileStore = new ProfileSqliteStore(sharedDb, { autoSeed: true })
    const companyStore = new CompanySqliteStore(sharedDb, { autoSeed: true })
    const logStore = new LogSqliteStore(sharedDb)

    expect(profileStore.count()).toBe(1821)
    expect(companyStore.count()).toBe(171)
    expect(logStore.cardLogsCount()).toBe(0)

    logStore.appendTabActivity({
      profileId: 'vp-ashutosh-pr-content-1',
      url: 'https://example.com',
      action: 'navigate'
    })
    expect(logStore.tabLogsCount()).toBe(1)

    sharedDb.close()
  })
})
