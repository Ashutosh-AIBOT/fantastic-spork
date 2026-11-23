import type { SiteSuiteManifest } from '../types'

export const notebooklmSuite: SiteSuiteManifest = {
  id: 'notebooklm',
  group: 'automation-flows',
  name: 'NotebookLM Studio',
  shortName: 'NotebookLM',
  icon: '📓',
  accent: '#f28b50',
  description: 'NotebookLM: notebooks, source packs, a recipe for every output it can make, chat prompts for scripts and posts, and a production queue.',
  urlPatterns: [{ host: 'notebooklm.google.com' }],
  capabilities: ['control-panel'],
  views: [{ id: 'studio', label: 'NotebookLM Studio', icon: '📓', hint: 'Notebooks, sources, outputs and the production queue' }],
  wide: true,
  sessionScope: 'profile',
  loginKind: 'google-sso',
  homeUrl: 'https://notebooklm.google.com'
}
