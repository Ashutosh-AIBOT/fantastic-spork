import { describe, expect, it } from 'vitest'
import {
  BUILTIN_SUITES,
  createSuiteRegistry,
  matchSuite,
  parseSuiteUrl,
  suiteRegistry,
  validateManifest,
  type SiteSuiteManifest
} from '../../../src/shared/suites'
import { exampleSuite } from '../../../src/shared/suites/examples/example-suite'

const base: SiteSuiteManifest = { id: 'acme', name: 'Acme', icon: '🅰️', urlPatterns: [{ host: 'app.acme.com' }] }

describe('validateManifest: the minimum is id, name, icon and one address', () => {
  it('accepts the minimum manifest', () => expect(validateManifest(base)).toEqual([]))

  it.each([
    ['bad id', { ...base, id: 'Acme!' }, /id must be/],
    ['missing name', { ...base, name: '' }, /name is required/],
    ['missing icon', { ...base, icon: '' }, /icon is required/],
    ['no patterns', { ...base, urlPatterns: [] }, /at least one pattern/],
    ['scheme in host', { ...base, urlPatterns: [{ host: 'https://acme.com' }] }, /host must be/],
    ['port in host', { ...base, urlPatterns: [{ host: 'acme.com:8080' }] }, /host must be/],
    ['path in host', { ...base, urlPatterns: [{ host: 'acme.com/x' }] }, /host must be/],
    ['uppercase host', { ...base, urlPatterns: [{ host: 'Acme.com' }] }, /host must be/],
    ['wildcard over a whole TLD', { ...base, urlPatterns: [{ host: '*.com' }] }, /host must be|too broad/],
    ['bare wildcard', { ...base, urlPatterns: [{ host: '*' }] }, /host must be/],
    ['bad path prefix', { ...base, urlPatterns: [{ host: 'acme.com', pathPrefix: 'board' }] }, /pathPrefix/],
    ['unknown capability', { ...base, capabilities: ['teleport' as never] }, /not known/],
    ['bad command name', { ...base, commands: [{ name: 'Run It', description: 'x' }] }, /command name/],
    ['command without description', { ...base, commands: [{ name: 'run', description: '' }] }, /needs a description/],
    ['bad session scope', { ...base, sessionScope: 'global' as never }, /sessionScope/]
  ])('%s is reported in plain words', (_n, manifest, re) => {
    expect(validateManifest(manifest as SiteSuiteManifest).join(' ')).toMatch(re)
  })

  it('lists every problem at once, not just the first', () => {
    expect(validateManifest({ id: 'X', name: '', icon: '', urlPatterns: [] } as unknown as SiteSuiteManifest).length).toBeGreaterThanOrEqual(4)
  })
})

describe('validateManifest: platform capability fields', () => {
  const bad = (extra: object) => validateManifest({ ...base, ...extra } as SiteSuiteManifest).join(' ')
  it('accepts valid values', () => {
    expect(validateManifest({ ...base, homeUrl: 'https://app.acme.com/', background: '#111b21', hasWorkspaces: true, workspaceApi: false, loginKind: 'qr' })).toEqual([])
  })
  it('rejects a bad homeUrl', () => {
    expect(bad({ homeUrl: 'http://app.acme.com' })).toMatch(/homeUrl/)
    expect(bad({ homeUrl: 'app.acme.com' })).toMatch(/homeUrl/)
  })
  it('rejects a bad background colour', () => expect(bad({ background: 'red' })).toMatch(/background/))
  it('rejects an unknown loginKind', () => expect(bad({ loginKind: 'password' })).toMatch(/loginKind/))
  it('rejects non-boolean flags', () => {
    expect(bad({ hasWorkspaces: 'yes' })).toMatch(/hasWorkspaces/)
    expect(bad({ workspaceApi: 1 })).toMatch(/workspaceApi/)
  })
})

describe('matching addresses to suites', () => {
  const reg = suiteRegistry
  it.each([
    ['https://app.slack.com/client/T123/C456', 'slack'],
    ['mycompany.slack.com', 'slack'],
    ['teams.microsoft.com/v2/', 'teams'],
    ['https://teams.live.com', 'teams'],
    ['web.whatsapp.com', 'whatsapp'],
    ['https://agents.excellencetechnologies.in/dashboard', 'agentwork'],
    ['AGENTS.EXCELLENCETECHNOLOGIES.IN', 'agentwork']
  ])('%s -> %s', (url, id) => expect(reg.match(url)?.id).toBe(id))

  it.each([
    'https://google.com',
    'https://slack.com.evil.example/login',
    'https://notslack.com',
    'https://evil.example/app.slack.com',
    'https://agents.excellencetechnologies.in.evil.io',
    'javascript:alert(1)',
    'file:///etc/passwd',
    '',
    '   '
  ])('does not claim %j', (url) => expect(reg.match(url)).toBeNull())

  it('the most specific pattern wins (exact host beats wildcard, longer path beats shorter)', () => {
    const suites: SiteSuiteManifest[] = [
      { ...base, id: 'wide', urlPatterns: [{ host: '*.acme.com' }] },
      { ...base, id: 'exact', urlPatterns: [{ host: 'app.acme.com' }] },
      { ...base, id: 'path', urlPatterns: [{ host: 'app.acme.com', pathPrefix: '/board' }] }
    ]
    expect(matchSuite(suites, 'https://x.acme.com')?.id).toBe('wide')
    expect(matchSuite(suites, 'https://app.acme.com/home')?.id).toBe('exact')
    expect(matchSuite(suites, 'https://app.acme.com/board/42')?.id).toBe('path')
    expect(matchSuite(suites, 'https://app.acme.com/boardroom')?.id).toBe('exact') // not a path-prefix match
  })

  it('a wildcard does not match the bare domain', () => {
    expect(matchSuite([{ ...base, urlPatterns: [{ host: '*.acme.com' }] }], 'https://acme.com')).toBeNull()
  })

  it('parseSuiteUrl accepts typed text without a scheme and only http(s)', () => {
    expect(parseSuiteUrl('app.slack.com')?.hostname).toBe('app.slack.com')
    expect(parseSuiteUrl('ftp://x.com')).toBeNull()
    expect(parseSuiteUrl('not a url at all')).toBeNull()
  })
})

describe('registry', () => {
  it('registers, lists, gets and filters by capability', () => {
    const r = createSuiteRegistry()
    r.register({ ...base, capabilities: ['split-view'] })
    r.register({ ...base, id: 'other', urlPatterns: [{ host: 'other.io' }] })
    expect(r.list().map((s) => s.id)).toEqual(['acme', 'other'])
    expect(r.get('acme')?.name).toBe('Acme')
    expect(r.withCapability('split-view').map((s) => s.id)).toEqual(['acme'])
  })

  it('refuses an invalid manifest with every reason listed', () => {
    expect(() => createSuiteRegistry().register({ ...base, id: 'X', name: '' })).toThrow(/not valid[\s\S]*id must be[\s\S]*name is required/)
  })

  it('refuses a duplicate id and an address another suite already owns', () => {
    const r = createSuiteRegistry([base])
    expect(() => r.register(base)).toThrow(/already registered/)
    expect(() => r.register({ ...base, id: 'thief' })).toThrow(/already owns/)
  })

  it('registered manifests cannot be changed from outside', () => {
    const r = createSuiteRegistry([base])
    expect(() => {
      ;(r.get('acme') as { name: string }).name = 'Hacked'
    }).toThrow()
  })
})

describe('built-in suites', () => {
  it('are Slack, Teams, WhatsApp and AgentWork, all valid and non-overlapping', () => {
    expect(BUILTIN_SUITES.map((s) => s.id)).toEqual(['slack', 'teams', 'whatsapp', 'agentwork', 'naukri', 'notebooklm'])
    for (const s of BUILTIN_SUITES) expect(validateManifest(s), s.id).toEqual([])
    expect(() => createSuiteRegistry(BUILTIN_SUITES)).not.toThrow()
  })

  it('the three chat platforms offer control, agent control, split view and channels; AgentWork offers control and agent control', () => {
    for (const id of ['slack', 'teams', 'whatsapp']) {
      expect(suiteRegistry.get(id)?.capabilities).toEqual(expect.arrayContaining(['control-panel', 'agent-control', 'split-view', 'channels']))
    }
    expect(suiteRegistry.get('agentwork')?.capabilities).toEqual(expect.arrayContaining(['control-panel', 'agent-control']))
    expect(suiteRegistry.get('agentwork')?.capabilities).not.toContain('split-view')
  })

  it('the AgentWork suite lists exactly the chat commands the app understands', () => {
    expect(suiteRegistry.get('agentwork')?.commands?.map((c) => c.name)).toEqual(['security', 'quality', 'qa', 'two-axis', 'gate', 'task', 'status', 'agents'])
  })

  it('chat platform suites point at their existing backend adapter', () => {
    expect(['slack', 'teams', 'whatsapp'].map((id) => suiteRegistry.get(id)?.platformId)).toEqual(['slack', 'teams', 'whatsapp'])
  })
})

describe('anyone can add a suite for any website', () => {
  it('the shipped template is valid and works end to end when registered', () => {
    expect(validateManifest(exampleSuite)).toEqual([])
    const r = createSuiteRegistry([...BUILTIN_SUITES, exampleSuite])
    expect(r.match('https://board.example.com/x')?.id).toBe('example-board')
    expect(r.match('https://app.example.com/board/1')?.id).toBe('example-board')
    expect(r.match('https://app.example.com/other')).toBeNull()
    expect(r.match('https://app.slack.com')?.id).toBe('slack') // existing suites keep working
  })

  it('a brand new site needs only the minimum manifest', () => {
    const r = createSuiteRegistry(BUILTIN_SUITES)
    r.register({ id: 'notion', name: 'Notion', icon: '📝', urlPatterns: [{ host: 'www.notion.so' }, { host: 'notion.so' }] })
    expect(r.match('https://www.notion.so/workspace')?.id).toBe('notion')
  })
})
