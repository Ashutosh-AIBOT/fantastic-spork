import type { SiteSuiteManifest } from '../types'

/**
 * COPY ME. A complete, valid suite for an imaginary site. It is NOT registered by default; it exists so
 * the template is compiled and tested. See docs/SUITES.md for the steps.
 */
export const exampleSuite: SiteSuiteManifest = {
  id: 'example-board',
  name: 'Example Board',
  icon: '📋',
  description: 'Example only: a task board site.',
  urlPatterns: [{ host: 'board.example.com' }, { host: 'app.example.com', pathPrefix: '/board' }],
  capabilities: ['control-panel', 'commands'],
  commands: [{ name: 'status', description: 'Show the board status: @example-board /status' }]
}
