import React from 'react'
import type { PowerRow } from '../../../../shared/contracts/collections'
import { onCount, ROOT, type TreeNode } from './tree-model'

interface ItemProps { node: TreeNode; path: string[]; depth: number; selected: string; open: ReadonlySet<string>; rows: ReadonlyMap<string, PowerRow>; onSelect: (path: string[]) => void; onToggle: (key: string) => void }

function Item({ node, path, depth, selected, open, rows, onSelect, onToggle }: ItemProps): React.JSX.Element {
  const key = path.join('/'); const isOpen = open.has(key); const count = onCount(node, rows)
  return (
    <li role="treeitem" aria-expanded={node.c || node.k ? isOpen : undefined} aria-selected={key === selected}>
      <div className={`powers-node${key === selected ? ' is-active' : ''}`} style={{ paddingLeft: 8 + depth * 14 }}>
        <button type="button" className="powers-chevron" aria-label={isOpen ? `Fold ${node.n}` : `Unfold ${node.n}`} disabled={!node.c && !node.k} onClick={() => onToggle(key)}>{node.c || node.k ? (isOpen ? '▾' : '▸') : ''}</button>
        <button type="button" className="powers-node-name" onClick={() => onSelect(path)}>
          <span aria-hidden>{node.pw ? '⚡' : '📁'}</span><span className="powers-group-title">{node.n}</span>
          {count ? <span className="powers-count">{count.on}/{count.total}</span> : null}
        </button>
      </div>
      {node.c && isOpen ? <ul role="group" className="powers-tree-list">{node.c.map((c) => <Item key={c.n} node={c} path={[...path, c.n]} depth={depth + 1} selected={selected} open={open} rows={rows} onSelect={onSelect} onToggle={onToggle} />)}</ul> : null}
      {node.k && !node.c && isOpen ? <ul role="group" className="powers-tree-list"><li><span className="powers-hint">Loading…</span></li></ul> : null}
    </li>
  )
}

/** The folders of src/All-Scrapping as a tree, the way they are on the disk. A folder with powers in it shows how many are on. */
export function PowerTree({ selected, open, rows, onSelect, onToggle }: { selected: string; open: ReadonlySet<string>; rows: ReadonlyMap<string, PowerRow>; onSelect: (path: string[]) => void; onToggle: (key: string) => void }): React.JSX.Element {
  return (
    <nav className="powers-groups" aria-label="All-Scrapping folders">
      <ul role="tree" className="powers-tree-list">
        <Item node={ROOT} path={[]} depth={0} selected={selected} open={open} rows={rows} onSelect={onSelect} onToggle={onToggle} />
      </ul>
    </nav>
  )
}
