import { fenceContext, safeProjectName } from './prompt-text'

export type AuditSuiteId = 'security' | 'quality' | 'qa' | 'two-axis' | 'gate'

export interface AuditSuite {
  id: AuditSuiteId
  name: string
  icon: string
  role: string
  /** Which portal agent role this audit is aimed at. */
  targetRole: string
  description: string
  buildPrompt: (projectName: string, scope?: string) => string
}

const REPORT = 'Return a structured markdown report. State plainly if you could not verify something; never claim a pass you did not check.'

export const AUDIT_SUITES: AuditSuite[] = [
  {
    id: 'security',
    name: 'Security & Secret Leak Audit',
    icon: '🛡️',
    role: 'Security Auditor',
    targetRole: 'architect',
    description: 'Credentials, injection vectors, sandbox and session isolation.',
    buildPrompt: (project, scope) =>
      [
        `You are the Chief Security Auditor for "${safeProjectName(project)}". Do a non-destructive security scan.`,
        fenceContext(scope, 'Scope: the whole workspace, configuration files and IPC boundaries.'),
        'Check:',
        '1. Secrets: hardcoded API keys, tokens, OAuth secrets, private keys, bundled .env files.',
        '2. Isolation: file writes, child processes and network requests stay inside their sandbox.',
        '3. Injection: IPC channels and handlers for command execution, injection, prototype pollution.',
        '4. Access control: session partitions (persist:card-*) prevent cross-card data leaks.',
        'Report: summary score (Passed / At Risk / Critical), each finding with file and severity, and a concrete fix.',
        REPORT
      ].join('\n\n')
  },
  {
    id: 'quality',
    name: 'Code Quality & Depth Audit',
    icon: '🏛️',
    role: 'Deep Codebase Architect',
    targetRole: 'architect',
    description: 'Module depth, interface boundaries, strict typing, duplication.',
    buildPrompt: (project, scope) =>
      [
        `You are the Lead Software Architect for "${safeProjectName(project)}". Do a deep design and code quality audit.`,
        fenceContext(scope, 'Scope: core application modules, components and shared services.'),
        'Check:',
        '1. Deep vs shallow modules and needless pass-through layers.',
        '2. Type safety: strict mode, no arbitrary any casts, typed errors.',
        '3. Coupling: circular dependencies, oversized files, change hotspots.',
        '4. Error handling: async work fails soft with clear diagnostics.',
        'Report: health rating (A/B/C/D), seam improvements, refactoring checklist.',
        REPORT
      ].join('\n\n')
  },
  {
    id: 'qa',
    name: 'QA & Test Matrix Verification',
    icon: '🧪',
    role: 'QA Testing Lead',
    targetRole: 'tester',
    description: 'Assertion quality, edge cases, regression protection, flakiness.',
    buildPrompt: (project, scope) =>
      [
        `You are the Senior QA Automation Engineer for "${safeProjectName(project)}". Verify the test suite.`,
        fenceContext(scope, 'Scope: unit, UI and integration tests and edge-case coverage.'),
        'Check:',
        '1. Assertions are meaningful; no false-green tests.',
        '2. Edge cases: empty input, null, offline, expired session, races.',
        '3. Regression protection for existing passing behaviour.',
        '4. Flakiness: timers, unawaited promises, environment-dependent tests.',
        'Report: coverage summary, missing scenarios, a step-by-step plan to add them.',
        REPORT
      ].join('\n\n')
  },
  {
    id: 'two-axis',
    name: 'Two-Axis Spec & Standards Review',
    icon: '🔍',
    role: 'Code Reviewer',
    targetRole: 'reviewer',
    description: 'Spec compliance and codebase standards, reported separately.',
    buildPrompt: (project, scope) =>
      [
        `You are the independent Code Reviewer for "${safeProjectName(project)}". Do a two-axis review.`,
        fenceContext(scope, 'Scope: the latest feature work, UI changes and IPC handlers.'),
        'Axis 1, Spec: does the code do exactly what was asked? Look for gaps, placeholders, stubs.',
        'Axis 2, Standards: does it follow this repo style, lint rules and naming? Are tests clean and fast?',
        'Report: Spec verdict (PASS / REVISE), Standards verdict (PASS / REVISE), actionable items. Do not merge the axes.',
        REPORT
      ].join('\n\n')
  },
  {
    id: 'gate',
    name: 'Head Agent Release Gate',
    icon: '👑',
    role: 'Swarm Orchestrator',
    targetRole: 'head',
    description: 'Combines security, quality, QA and review into one ship / block decision.',
    buildPrompt: (project, scope) =>
      [
        `You are the Swarm Orchestrator for "${safeProjectName(project)}". Produce a release-readiness report.`,
        fenceContext(scope, 'Scope: the complete project state.'),
        'Gate checklist:',
        '1. Security: zero critical or high findings.',
        '2. Tests: all pass, none flaky.',
        '3. Build and typecheck: clean.',
        '4. UX: no blank screens, offline handled.',
        'Deliver: decision [APPROVED FOR SHIP] or [BLOCKED], with the evidence for each checklist line.',
        REPORT
      ].join('\n\n')
  }
]

export function findAuditSuite(id: string): AuditSuite | undefined {
  return AUDIT_SUITES.find((s) => s.id === id)
}
