/** One finding format for every scanner: adapters, merging of duplicates, and the reasoned allowlist. */
export { makeFinding, mergeKey, severityRank, toMalwareFinding, worse, type AdapterResult, type Finding, type Severity, type TargetKind } from './schema'
export { mergeFindings } from './merge'
export { AllowlistStore, applyAllowlist, excusedBy, sha256File, type AllowEntry } from './allowlist'
export { parseChkrootkit, parseClamav, parseLynis, parsePacmanQkk, parsePolinrider, parseRkhunter, parseYara } from './adapters-text'
export { parseDefender, parseGitleaks, parseGuarddog, parseOsv, parseTrivy } from './adapters-json'

import { parseChkrootkit, parseClamav, parseLynis, parsePacmanQkk, parsePolinrider, parseRkhunter, parseYara } from './adapters-text'
import { parseDefender, parseGitleaks, parseGuarddog, parseOsv, parseTrivy } from './adapters-json'
import type { AdapterResult } from './schema'

/** Tool id (as in the tool registry) → its parser. */
export const ADAPTERS: Readonly<Record<string, (out: string) => AdapterResult>> = {
  'scan-mac-linux.sh': parsePolinrider, clamav: parseClamav, yara: parseYara, rkhunter: parseRkhunter, chkrootkit: parseChkrootkit,
  lynis: parseLynis, 'pacman -Qkk': parsePacmanQkk, 'osv-scanner': parseOsv, guarddog: (o) => parseGuarddog(o), gitleaks: parseGitleaks,
  trivy: parseTrivy, defender: parseDefender
}
