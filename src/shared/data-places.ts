/** Everything the app writes under `~/.cosmic`, what is in it and how long it is kept. A test checks the code does not create a folder that is missing here. */
export interface DataPlace { dir: string; label: string; keeps: string; retention: string }
export const DATA_PLACES: readonly DataPlace[] = [
  { dir: 'report', label: 'Xomni Work journal', keeps: 'What Xomni and the agents did, one file per day (report/work).', retention: '90 days' },
  { dir: 'desk', label: 'Knowledge Desk', keeps: 'News, important and critical items you and the agents kept, one file per day.', retention: 'For ever (by design)' },
  { dir: 'mirror', label: 'Orbit Mirror', keeps: 'The daily analysis of your logs and the advice with its status.', retention: 'Advice for ever; analyses kept' },
  { dir: 'scraper-control', label: 'Scraper Controller', keeps: 'Per-profile scraper switches, grants, learning times, job choices.', retention: 'Until you change it' },
  { dir: 'github-sync', label: 'GitHub sync', keeps: 'Settings, the list of what was pushed, files waiting to be pushed, daily reports.', retention: 'Reports 60 days; the outbox is cleared after a push is checked' },
  { dir: 'chats', label: 'Chat copies', keeps: 'A copy of each card\'s chats for the analysis and the archive. The chats themselves stay in the app.', retention: 'Overwritten per card' },
  { dir: 'chat-summary', label: 'Old chat and research summaries', keeps: 'Which old chats and research were already summarised (the summaries are on the Desk).', retention: 'Last 5,000 items' },
  { dir: 'workspace', label: 'Xomni Workspace', keeps: 'Pages, notes and reports made by you and your agents.', retention: 'Until you delete them' },
  { dir: 'day-brain', label: 'Day brain', keeps: 'Its switch, the morning plan draft and any proposed re-plan.', retention: 'Per day' },
  { dir: 'context', label: 'Agent context files', keeps: 'The short files every agent reads first (who you are, goals, the day\'s digest).', retention: 'Rewritten daily' },
  { dir: 'morning-reports', label: 'Morning reports', keeps: 'The laptop\'s morning check results.', retention: 'Kept' },
  { dir: 'agent-lane', label: 'Agent code lane', keeps: 'The lane\'s settings and its own working copy of the code.', retention: 'Until removed' }
]
export interface DataPlaceView extends DataPlace { path: string; exists: boolean; bytes: number; files: number }
