export type RepoName = 'open-connector' | 'public-apis' | 'awesome-mcp-servers'
export interface RepoSpec { name: RepoName; url: string }
export type CheckId = 'license' | 'lockfile' | 'install-scripts' | 'obfuscation' | 'ioc' | 'sandbox' | 'index-build' | 'index-tests'
export interface CheckItem { id: CheckId; status: 'pass' | 'fail' | 'warn'; detail: string }
export interface LockDiff { added: string[]; removed: string[]; changed: string[] }
export interface CheckReport { ok: boolean; items: CheckItem[]; licenseChanged: boolean; lockfileDiff: LockDiff }
export interface Version { dir: string; sha: string }
export interface ReviewCard { risk: 'low' | 'medium' | 'high'; summary: string; newDependencies: string[]; needsLicenseConfirm: boolean }
