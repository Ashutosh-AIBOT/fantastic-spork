import type { SuiteFacts } from '../../../../../../components/kit'

/** What the AgentWork suite says about itself. Endpoints match `main/portal-client.ts`. */
export const agentworkFacts: SuiteFacts = {
  suiteId: 'agentwork',
  name: 'AgentWork',
  apis: {
    intro: 'Calls go to the AgentWork portal with the web session of the profile. A failure is shown with the portal\'s own reason.',
    caption: 'Portal endpoints',
    rows: [
      { label: 'GET /api/health', value: 'Is the portal reachable and signed in' },
      { label: 'GET /api/agent-directory', value: 'List the agents you can ask' },
      { label: 'POST /api/query', value: 'Send a task or an audit request to an agent' },
      { label: 'GET /api/sessions/{id}/events', value: 'Read the progress of a run' },
      { label: 'POST /api/agent-profiles/work/projects', value: 'Create a project on the portal' }
    ]
  },
  storage: [
    { label: 'Web login', value: 'Session partition of the profile', note: 'The same login the AgentWork tab uses; signing in in the tab signs in the panel.' },
    { label: 'Run history', value: 'Browser storage of this computer', note: 'Only the status of each run (title, status, ids, error), per project. No task text or events.' },
    { label: 'Panel state', value: 'Kept in the app while it is open', note: 'Chosen agent and the last command.' }
  ],
  permissions: [
    { label: 'run-audits', value: 'Declared by the suite for starting an audit', note: 'The app does not check it yet.' },
    { label: 'send-tasks', value: 'Declared by the suite for sending a task', note: 'The app does not check it yet.' }
  ],
  actions: [
    { label: 'run_audit', value: 'Start an audit', note: 'Declared permission: run-audits' },
    { label: 'send_task', value: 'Send a task to an agent', note: 'Declared permission: send-tasks' }
  ],
  rules: [
    { label: 'Progress', value: 'Shown from the portal events, never guessed' },
    { label: 'Result', value: 'A failed call is shown as failed with the portal\'s reason' }
  ]
}
