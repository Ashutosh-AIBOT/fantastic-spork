# Remediation tickets (security, data safety, observability, scale, CI)

Tracer-bullet slices; each ticket is demoable on its own. Work in the order of the frontier below.

| # | Track | Title | Blocked by | Status |
|---|---|---|---|---|
| [01](issues/01-no-bridge-on-card-views.md) | Security | Third-party card pages get no privileged bridge | - | ready-for-agent |
| [02](issues/02-sandbox-and-isolation.md) | Security | Sandbox and context isolation on every web surface | #01 | ready-for-agent |
| [03](issues/03-ipc-sender-validation.md) | Security | Privileged IPC only accepts trusted senders | - | ready-for-agent |
| [04](issues/04-secrets-not-bundled.md) | Security | Secrets stay out of the packaged app and repo | - | ready-for-agent |
| [05](issues/05-safe-admin-defaults.md) | Security | No default admin credentials or open admin mode | - | ready-for-agent |
| [06](issues/06-navigation-and-permission-lockdown.md) | Security | Lock down navigation, popups and web permission requests | #01 | ready-for-agent |
| [07](issues/07-dependency-and-secret-scanning.md) | Security | Automated dependency and secret scanning in CI | #41 | ready-for-agent |
| [08](issues/08-sanitize-rendered-messages.md) | Security | Rendered message content cannot execute script | - | ready-for-agent |
| [09](issues/09-atomic-store-writes.md) | Data safety | Stores write atomically with a backup | - | ready-for-agent |
| [10](issues/10-persist-company-id.md) | Data safety | Profile company membership survives a restart | - | ready-for-agent |
| [11](issues/11-company-scoped-data.md) | Data safety | Company-scoped data paths and queries | #10 | ready-for-agent |
| [12](issues/12-view-resolver-strict-match.md) | Data safety | Views resolve only to their own card or profile | - | ready-for-agent |
| [13](issues/13-stored-data-versioning.md) | Data safety | Versioned stored-data schemas with migrations | #09 | ready-for-agent |
| [14](issues/14-auto-reply-requires-agent-write.md) | Agent safety | Auto-reply cannot post without agent write permission | - | ready-for-agent |
| [15](issues/15-auto-reply-real-drafts-and-limits.md) | Agent safety | Auto-reply sends real generated replies with limits and a kill switch | #14 | ready-for-agent |
| [16](issues/16-agent-action-audit-trail.md) | Agent safety | Every agent action leaves an audit record | #17 | ready-for-agent |
| [17](issues/17-structured-logger.md) | Observability | One structured logger with levels, correlation ids and redaction | - | ready-for-agent |
| [18](issues/18-persistent-rotating-logs.md) | Observability | Logs persist to rotating files per scope | #17 | ready-for-agent |
| [19](issues/19-redaction-guarantee-tests.md) | Observability | Tests that prove logs never contain secrets | #17 | ready-for-agent |
| [20](issues/20-log-sync-cycles.md) | Observability | Sync engine logs every cycle | #17 | ready-for-agent |
| [21](issues/21-log-slack-delivery.md) | Observability | Slack sends and Direct API calls are logged | #17 | ready-for-agent |
| [22](issues/22-log-teams-delivery.md) | Observability | Teams delivery and sync are logged | #17 | ready-for-agent |
| [23](issues/23-log-whatsapp-delivery.md) | Observability | WhatsApp delivery and connection state are logged | #17 | ready-for-agent |
| [24](issues/24-log-agent-runs.md) | Observability | Agent and delegation runs are logged | #17 | ready-for-agent |
| [25](issues/25-log-ipc-and-crashes.md) | Observability | IPC errors and renderer crashes are captured | #17 | ready-for-agent |
| [26](issues/26-log-auth-and-session-events.md) | Observability | Auth and session events are logged | #17 | ready-for-agent |
| [27](issues/27-log-security-events.md) | Observability | Security events are logged as their own stream | #03, #06 | ready-for-agent |
| [28](issues/28-logs-viewer-page.md) | Observability pages | Logs viewer page in the dashboard | #18 | ready-for-agent |
| [29](issues/29-health-overview-page.md) | Observability pages | Health overview page | #17 | ready-for-agent |
| [30](issues/30-sync-status-page.md) | Observability pages | Sync status page | #20 | ready-for-agent |
| [31](issues/31-agent-activity-timeline.md) | Observability pages | Agent activity timeline page | #16, #24 | ready-for-agent |
| [32](issues/32-security-events-page.md) | Observability pages | Security events page | #27 | ready-for-agent |
| [33](issues/33-error-inbox-page.md) | Observability pages | Error inbox page with grouping | #25, #28 | ready-for-agent |
| [34](issues/34-delivery-metrics-page.md) | Observability pages | Delivery metrics page | #20, #21 | ready-for-agent |
| [35](issues/35-export-diagnostics-bundle.md) | Observability pages | One-click redacted diagnostics bundle | #18, #19 | ready-for-agent |
| [36](issues/36-history-pagination.md) | Scale | Chat history loads in pages | - | ready-for-agent |
| [37](issues/37-delta-store-compaction.md) | Scale | Delta store compaction | #09 | ready-for-agent |
| [38](issues/38-lazy-card-views.md) | Scale | Card views load lazily and are capped | #12 | ready-for-agent |
| [39](issues/39-bounded-memory-caches.md) | Scale | In-memory caches have bounds | - | ready-for-agent |
| [40](issues/40-performance-budget-test.md) | Scale | Performance budget test at realistic volume | #36, #37 | ready-for-agent |
| [41](issues/41-fix-lockfile-drift.md) | CI and tests | CI install passes (lockfile in sync) | - | ready-for-agent |
| [42](issues/42-required-ci-checks.md) | CI and tests | Typecheck, tests and architecture checks run on every PR | #41 | ready-for-agent |
| [43](issues/43-electron-e2e-smoke.md) | CI and tests | End-to-end smoke test of the real app | #41 | ready-for-agent |
| [44](issues/44-platform-contract-tests.md) | CI and tests | Per-platform contract tests for Slack, Teams and WhatsApp | - | ready-for-agent |
| [45](issues/45-deflake-whatsapp-off-test.md) | CI and tests | Fix the flaky multiplatform whatsapp-off test | - | ready-for-agent |
| [46](issues/46-coverage-reporting.md) | CI and tests | Coverage reporting with a floor | #42 | ready-for-agent |
| [47](issues/47-remove-dead-code.md) | Docs and cleanup | Remove dead and unreferenced code | #42 | ready-for-agent |
| [48](issues/48-docs-match-decisions.md) | Docs and cleanup | Docs and agent guides match the decisions made | #14 | ready-for-agent |
| [49](issues/49-sanitize-git-history.md) | Docs and cleanup | Remove the old malware payload commit from history (needs owner decision) | - | needs-human-decision |
| [50](issues/50-clear-lint-backlog.md) | CI and tests | Clear the lint backlog and make lint blocking again | #41 | ready-for-agent |

## Frontier (no blockers, ready now)

#01, #03, #04, #05, #08, #09, #10, #12, #14, #17, #36, #39, #41, #44, #45

## Suggested first wave

Security first (#01, #03, #04, #05, #08), CI green (#41), logger foundation (#17), data safety (#09, #10, #12), auto-reply safety (#14).
