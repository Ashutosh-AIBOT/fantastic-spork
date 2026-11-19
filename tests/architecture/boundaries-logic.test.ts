import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { extractSpecifiers, findViolations, type SourceFile } from './helpers/boundaries'

/** Proves the checker itself works, using in-memory files (no disk). */
const ROOT = '/virtual/src'
const f = (path: string, text: string): SourceFile => ({ path: `${ROOT}/${path}`, text })

describe('extractSpecifiers', () => {
  it('finds static, type, re-export, dynamic and require specifiers (also multi-line)', () => {
    const text = `
      import a from './a'
      import type { B } from "../b"
      import {
        c,
        d
      } from '../../c'
      export * from './e'
      export { g } from './g'
      const h = await import('./h')
      const i = require('./i')
      import 'side-effect'
    `
    expect(extractSpecifiers(text).sort()).toEqual(
      ['./a', '../b', '../../c', './e', './g', './h', './i', 'side-effect'].sort()
    )
  })
})

describe('layer-direction', () => {
  it('allows main -> shared, renderer -> shared, preload -> shared', () => {
    const files = [
      f('main/a.ts', `import x from '../shared/x'`),
      f('renderer/src/b.tsx', `import x from '../../shared/x'`),
      f('preload/c.ts', `import x from '../shared/x'`)
    ]
    expect(findViolations(files, ROOT, [])).toEqual([])
  })

  it('flags renderer -> main, main -> renderer, shared -> main and preload -> main', () => {
    const files = [
      f('renderer/src/a.tsx', `import x from '../../main/store'`),
      f('main/b.ts', `import x from '../renderer/src/ui'`),
      f('shared/c.ts', `import x from '../main/store'`),
      f('preload/d.ts', `import x from '../main/store'`)
    ]
    const v = findViolations(files, ROOT, [])
    expect(v.map((x) => x.rule)).toEqual(['layer-direction', 'layer-direction', 'layer-direction', 'layer-direction'])
  })

  it('resolves @shared and @renderer aliases and ignores packages', () => {
    const files = [
      f('main/a.ts', `import x from '@shared/x'; import e from 'electron'`),
      f('main/b.ts', `import x from '@renderer/components/Foo'`)
    ]
    const v = findViolations(files, ROOT, [])
    expect(v).toHaveLength(1)
    expect(v[0].from).toBe('main/b.ts')
  })
})

describe('no-deep-import', () => {
  const mod = `${ROOT}/main/platforms/slack`

  it('allows importing a module through its index, and any import from inside the module', () => {
    const files = [
      f('main/dashboard/sync.ts', `import { suite } from '../platforms/slack'`),
      f('main/dashboard/sync2.ts', `import { suite } from '../platforms/slack/index'`),
      f('main/platforms/slack/suite.ts', `import { read } from './reader/read'`)
    ]
    expect(findViolations(files, ROOT, [mod])).toEqual([])
  })

  it('flags an outside import of a module internal', () => {
    const files = [f('main/dashboard/sync.ts', `import { read } from '../platforms/slack/reader/read'`)]
    const v = findViolations(files, ROOT, [mod])
    expect(v).toHaveLength(1)
    expect(v[0]).toMatchObject({ rule: 'no-deep-import', from: 'main/dashboard/sync.ts' })
  })

  it('does not confuse a sibling folder with a similar name', () => {
    const files = [f('main/dashboard/sync.ts', `import { x } from '../platforms/slack-legacy/x'`)]
    expect(findViolations(files, ROOT, [mod])).toEqual([])
  })
})

describe('suite and collection layout', () => {
  const root = '/r/src'
  it('group folders are containers, suites are modules, and inner folders are internal', async () => {
    const { isModuleDir } = await import('./helpers/source-files')
    expect(isModuleDir(root, '/r/src/All-Scrapping/suites-collection')).toBe(false)
    expect(isModuleDir(root, '/r/src/All-Scrapping/suites-collection/full-control')).toBe(false)
    expect(isModuleDir(root, '/r/src/All-Scrapping/suites-collection/full-control/slack')).toBe(true)
    expect(isModuleDir(root, '/r/src/All-Scrapping/suites-collection/full-control/slack/main')).toBe(false)
    expect(isModuleDir(root, '/r/src/cards-collection')).toBe(false)
    expect(isModuleDir(root, '/r/src/cards-collection/freelancer')).toBe(true)
    expect(isModuleDir(root, '/r/src/cards-collection/freelancer/renderer')).toBe(false)
    expect(isModuleDir(root, '/r/src/components')).toBe(false)
    expect(isModuleDir(root, '/r/src/components/ui')).toBe(true)
    expect(isModuleDir(root, '/r/src/xomni')).toBe(true)
    expect(isModuleDir(root, '/r/src/main/dashboard')).toBe(true)
  })
  it('a suite has two doors: index.ts and renderer/index.ts; anything deeper is a violation', () => {
    const suite = join(root, 'All-Scrapping/suites-collection/full-control/slack')
    const importer = (spec: string, from: string) => findViolations(
      [{ path: join(root, from), text: `import x from '${spec}'` }], root, [suite]
    ).map((v) => v.rule)
    expect(importer('../All-Scrapping/suites-collection/full-control/slack', 'main/a.ts')).toEqual([])
    expect(importer('../../All-Scrapping/suites-collection/full-control/slack/renderer', 'renderer/src/a.ts')).toEqual([])
    expect(importer('../All-Scrapping/suites-collection/full-control/slack/main/reader', 'main/a.ts')).toEqual(['no-deep-import'])
    expect(importer('./main/reader', 'All-Scrapping/suites-collection/full-control/slack/index.ts')).toEqual([])
  })
})
