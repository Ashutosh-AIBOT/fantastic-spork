import type { SiteSuiteManifest } from '../types'

export const naukriSuite: SiteSuiteManifest = {
  id: 'naukri',
  group: 'jobportals-scrapper',
  name: 'Naukri',
  icon: '💼',
  accent: '#2563eb',
  description: 'Naukri: the newest jobs for your profile, a schedule, run logs and apply permissions.',
  urlPatterns: [{ host: 'naukri.com' }, { host: '*.naukri.com' }],
  capabilities: ['control-panel', 'schedule'],
  views: [{ id: 'jobs', label: 'Naukri Jobs', icon: '🗂️', hint: 'Every job found, as cards with filters and times' }],
  wide: true,
  sessionScope: 'profile'
}
