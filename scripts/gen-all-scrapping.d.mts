export function slug(text: string, max?: number): string
export function render(domains: Array<{ n: number; name: string; group: string; sources: number }>, categories: Array<{ key: string; title: string; about: string; people: Array<{ name: string; role: string; country: string }> }>, websites?: Map<number, unknown[]>): Record<string, string>
export function currentFiles(): Record<string, string>
export interface TreeNode { n: string; p?: string; pw?: string; f?: string[]; c?: TreeNode[] }
export function scanTree(dir?: string, rel?: string): TreeNode
export const TREE_INDEX_FILE: string
export const TREE_BRANCH_DIR: string
export const TREE_INLINE_LIMIT: number
export function splitTree(root: TreeNode, inlineLimit?: number): { index: TreeNode; branches: Record<string, TreeNode> }
export function treeFiles(): Record<string, string>
export function isDomainGroup(p: string[]): boolean
export function websitesByDomain(): Map<number, unknown[]>
export function renderCompanies(domains: Array<{ key: string; title: string; about: string; companies: Array<{ name: string; about: string; country: string; stage: string }> }>): Record<string, string>
export function renderBoards(): Record<string, string>
