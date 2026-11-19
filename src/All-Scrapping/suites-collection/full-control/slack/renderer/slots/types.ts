/** What every Slack rail page receives from the core (same as `SuiteSlotProps`, kept here so the suite needs no core import). */
export interface SuiteSlotPageProps { suiteId: string; projectId?: string; onClose: () => void }
