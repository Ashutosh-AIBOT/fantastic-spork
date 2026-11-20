import tree from '../../../../All-Scrapping/tree.generated.json'
import type { PowerRow } from '../../../../shared/contracts/collections'

/** One folder of src/All-Scrapping: name, what it is for, the files directly in it, the power it switches on, and its folders. Read from the disk by scripts/gen-all-scrapping.mjs. */
export interface TreeNode { n: string; p?: string; pw?: string; f?: string[]; c?: TreeNode[]; /** A suite's own list of what it provides and what it may do (from its suite.json). */ i?: { provides: string[]; permissions: string[] } }

export const ROOT: TreeNode = tree as TreeNode

/** The folder at a path of names (from All-Scrapping), or null. */
export function nodeAt(path: readonly string[], root: TreeNode = ROOT): TreeNode | null {
  let node: TreeNode | undefined = root
  for (const name of path) node = node?.c?.find((c) => c.n === name)
  return node ?? null
}

/** Every power id in a folder and below it. */
export function powersIn(node: TreeNode): string[] {
  return [...(node.pw ? [node.pw] : []), ...(node.c ?? []).flatMap(powersIn)]
}

/** How many powers are on, out of how many, in a folder and below it; null when it has none. */
export function onCount(node: TreeNode, rows: ReadonlyMap<string, PowerRow>): { on: number; total: number } | null {
  const mine = powersIn(node).map((id) => rows.get(id)).filter((r): r is PowerRow => Boolean(r))
  return mine.length ? { on: mine.filter((r) => r.state !== 'not-added').length, total: mine.length } : null
}

export const countFolders = (node: TreeNode): number => (node.c ?? []).length
