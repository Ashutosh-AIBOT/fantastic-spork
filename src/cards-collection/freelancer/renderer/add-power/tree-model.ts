import indexJson from '../../../../All-Scrapping/tree.index.json'
import type { PowerRow } from '../../../../shared/contracts/collections'

/** One folder of src/All-Scrapping: name, what it is for, the files directly in it, the power it switches on, and its folders. Read from the disk by scripts/gen-all-scrapping.mjs. Small top-level branches ride inside the index; large ones (jobs-scrapper, world-scrapper) arrive as skeletons — level-2 names plus `pwIds`, every power id below — and their full subtree loads on first open via loadBranch. */
export interface TreeNode { n: string; p?: string; pw?: string; f?: string[]; c?: TreeNode[]; /** A suite's own list of what it provides and what it may do (from its suite.json). */ i?: { provides: string[]; permissions: string[] }; /** Every power id in this folder and below it (skeleton nodes only, so counts work before the branch loads). */ pwIds?: string[]; /** True on a skeleton node that has children not loaded yet. */ k?: boolean }

export const ROOT: TreeNode = indexJson as TreeNode

/** The lazy branches: folder name -> its full-subtree chunk. Literal imports so each becomes its own bundle chunk, fetched only when the folder is first opened. */
const BRANCH_LOADERS: Record<string, () => Promise<{ default: unknown }>> = {
  'jobs-scrapper': () => import('../../../../All-Scrapping/tree.branches/jobs-scrapper.json'),
  'world-scrapper': () => import('../../../../All-Scrapping/tree.branches/world-scrapper.json')
}
const loaded = new Set((ROOT.c ?? []).filter((c) => !BRANCH_LOADERS[c.n]).map((c) => c.n))
const pending = new Map<string, Promise<TreeNode | null>>()

/** True when a top-level folder's full subtree is already here (inline in the index, or loaded). */
export function isBranchLoaded(name: string): boolean { return !BRANCH_LOADERS[name] || loaded.has(name) }

/** Load a lazy top-level branch's full subtree, swap it into ROOT, and remember it. Concurrent calls share one fetch; inline or unknown folders resolve to the node already in ROOT. */
export function loadBranch(name: string): Promise<TreeNode | null> {
  const node = (): TreeNode | null => (ROOT.c ?? []).find((c) => c.n === name) ?? null
  const loader = BRANCH_LOADERS[name]
  if (!loader || loaded.has(name)) return Promise.resolve(node())
  const inFlight = pending.get(name)
  if (inFlight) return inFlight
  const p = loader().then((mod) => {
    const branch = mod.default as TreeNode
    const at = (ROOT.c ?? []).findIndex((c) => c.n === name)
    if (at >= 0 && ROOT.c) ROOT.c[at] = branch
    loaded.add(name)
    pending.delete(name)
    return branch
  }, (e: unknown) => { pending.delete(name); throw e })
  pending.set(name, p)
  return p
}

/** The folder at a path of names (from All-Scrapping), or null. Null while its branch is still loading. */
export function nodeAt(path: readonly string[], root: TreeNode = ROOT): TreeNode | null {
  let node: TreeNode | undefined = root
  for (const name of path) node = node?.c?.find((c) => c.n === name)
  return node ?? null
}

/** Every power id in a folder and below it. A skeleton leaf (children not loaded) answers from its precomputed pwIds. */
export function powersIn(node: TreeNode): string[] {
  if (node.c) return [...(node.pw ? [node.pw] : []), ...node.c.flatMap(powersIn)]
  return node.pwIds ?? (node.pw ? [node.pw] : [])
}

/** How many powers are on, out of how many, in a folder and below it; null when it has none. */
export function onCount(node: TreeNode, rows: ReadonlyMap<string, PowerRow>): { on: number; total: number } | null {
  const mine = powersIn(node).map((id) => rows.get(id)).filter((r): r is PowerRow => Boolean(r))
  return mine.length ? { on: mine.filter((r) => r.state !== 'not-added').length, total: mine.length } : null
}

export const countFolders = (node: TreeNode): number => (node.c ?? []).length
