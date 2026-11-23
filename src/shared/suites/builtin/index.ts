import type { SiteSuiteManifest } from '../types'
import { agentworkSuite } from './agentwork'
import { naukriSuite } from './naukri'
import { notebooklmSuite } from './notebooklm'
import { slackSuite } from './slack'
import { teamsSuite } from './teams'
import { whatsappSuite } from './whatsapp'

/** Suites shipped with the app. To add one: create its manifest file here and list it below. */
export const BUILTIN_SUITES: readonly SiteSuiteManifest[] = [slackSuite, teamsSuite, whatsappSuite, agentworkSuite, naukriSuite, notebooklmSuite]
