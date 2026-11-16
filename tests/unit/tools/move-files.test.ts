import { describe, expect, it } from 'vitest'
import { applyMoves } from '../../../scripts/move-files.mjs'

const files = {
  'src/main/a/index.ts': "export * from './core'\nimport x from '../shared-util'\n",
  'src/main/a/core.ts': "import { s } from '../../shared/s'\nimport u from '@shared/s'\nexport const c = 1\n",
  'src/main/shared-util.ts': 'export default 1\n',
  'src/shared/s.ts': 'export const s = 1\n',
  'src/main/user.ts': "import { c } from './a'\nimport { c as d } from './a/core'\nconst m = () => import('./a/core')\n",
  'src/main/untouched.ts': "import { s } from '../shared/s'\n",
  'src/renderer/src/icon.ts': "import png from '../../../resources/icon.png?asset'\nimport { c } from '../../main/a/core'\n",
  'tests/unit/a.test.ts': "import { c } from '../../src/main/a/core'\nvi.mock('../../src/main/a/core', () => ({}))\nvi.importActual('../../src/main/a/core')\n",
  'resources/icon.png': '',
  'src/main/a/AGENTS.md': '# a\n'
}
const moves = [{ from: 'src/main/a', to: 'src/suites-collection/full-control/a/main' }]
const run = () => applyMoves(files, moves)

describe('applyMoves', () => {
  it('moves a folder with everything in it', () => {
    const { files: out, map } = run()
    expect(Object.keys(out).sort()).toContain('src/suites-collection/full-control/a/main/core.ts')
    expect(Object.keys(out)).toContain('src/suites-collection/full-control/a/main/AGENTS.md')
    expect(out['src/main/a/core.ts']).toBeUndefined()
    expect(map.get('src/main/a/index.ts')).toBe('src/suites-collection/full-control/a/main/index.ts')
  })
  it('fixes the imports inside moved files (relative and @shared alias)', () => {
    const out = run().files
    expect(out['src/suites-collection/full-control/a/main/index.ts']).toContain("from '../../../../main/shared-util'")
    expect(out['src/suites-collection/full-control/a/main/core.ts']).toContain("from '../../../../shared/s'")
    expect(out['src/suites-collection/full-control/a/main/core.ts']).toContain("from '@shared/s'")
  })
  it('fixes importers: folder (index) style, file style and dynamic import', () => {
    const t = run().files['src/main/user.ts']
    expect(t).toContain("from '../suites-collection/full-control/a/main'")
    expect(t).toContain("from '../suites-collection/full-control/a/main/core'")
    expect(t).toContain("import('../suites-collection/full-control/a/main/core')")
  })
  it('fixes vi.mock and vi.importActual paths in tests', () => {
    const t = run().files['tests/unit/a.test.ts']
    expect(t.match(/suites-collection\/full-control\/a\/main\/core/g)).toHaveLength(3)
    expect(t).not.toContain('src/main/a/core')
  })
  it('leaves files that point at nothing that moved exactly as they were', () => {
    const out = run().files
    expect(out['src/main/untouched.ts']).toBe(files['src/main/untouched.ts'])
    expect(out['src/main/shared-util.ts']).toBe(files['src/main/shared-util.ts'])
  })
  it('keeps ?asset query strings and non-code targets', () => {
    expect(run().files['src/renderer/src/icon.ts']).toContain("'../../../resources/icon.png?asset'")
    expect(run().files['src/renderer/src/icon.ts']).toContain("from '../../suites-collection/full-control/a/main/core'")
  })
  it('a moved file may keep importing a sibling that moved with it', () => {
    expect(run().files['src/suites-collection/full-control/a/main/index.ts']).toContain("export * from './core'")
  })
  it('moves a single file and rewrites its importers', () => {
    const out = applyMoves(files, [{ from: 'src/main/shared-util.ts', to: 'src/main/util/shared-util.ts' }]).files
    expect(out['src/main/util/shared-util.ts']).toBe('export default 1\n')
    expect(out['src/main/a/index.ts']).toContain("from '../util/shared-util'")
  })
  it('leaves the files named in keep exactly as they were, even if they point at moved code', () => {
    const out = applyMoves(files, moves, ['src/main/user.ts']).files
    expect(out['src/main/user.ts']).toBe(files['src/main/user.ts'])
    expect(out['src/main/untouched.ts']).toBe(files['src/main/untouched.ts'])
  })
})

