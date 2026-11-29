import type { WorkItem } from './workspace'

/** A ready newspaper for the owner's first page: every line is filled by the app from real values (no network, no script of its own; the frame's bridge does the filling). */
export const TODAY_PAPER: Pick<WorkItem, 'title' | 'kind' | 'format' | 'icon' | 'body'> = {
  title: 'Today newspaper', kind: 'newspaper', format: 'html', icon: '📰',
  body: `<h1>Today · <span data-bind="date.today"></span></h1>
<h2>My goal</h2><p><b data-bind="goal.headline"></b></p><p>Overall progress: <span data-bind="goal.overall"></span>%</p>
<h2>Stage 1</h2><p><span data-bind="goal.stage.1.target"></span> — <span data-bind="goal.stage.1.status"></span> (<span data-bind="goal.stage.1.pct"></span>%)</p>
<h2>Work today</h2><p>Done <span data-bind="work.done"></span> · open <span data-bind="work.open"></span> · missed <span data-bind="work.missed"></span></p><div data-bind="work.tasks"></div>
<h2>Best jobs today</h2><div data-bind="jobs.top"></div>
<h2>Best leads today</h2><div data-bind="leads.top"></div>`
}
