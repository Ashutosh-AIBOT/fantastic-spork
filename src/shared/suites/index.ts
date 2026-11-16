import { BUILTIN_SUITES } from './builtin'
import { createSuiteRegistry } from './registry'

export * from './types'
export { validateManifest } from './validate'
export { matchSuite, parseSuiteUrl } from './match'
export { createSuiteRegistry, type SuiteRegistry } from './registry'
export { BUILTIN_SUITES } from './builtin'

/** The app-wide registry, pre-loaded with the built-in suites. */
export const suiteRegistry = createSuiteRegistry(BUILTIN_SUITES)
