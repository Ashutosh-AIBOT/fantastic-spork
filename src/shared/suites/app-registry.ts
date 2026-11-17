import { BUILTIN_SUITES } from './builtin'
import { createSuiteRegistry } from './registry'

/** The app-wide registry, pre-loaded with the built-in suites. */
export const suiteRegistry = createSuiteRegistry(BUILTIN_SUITES)
