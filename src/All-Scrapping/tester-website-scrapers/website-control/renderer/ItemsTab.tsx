import React from 'react'
import { StoredTable } from './StoredTable'

/** What was scraped from this website, newest first: a page at a time, with search, group and day (read from the storage, not all loaded at once). */
export function ItemsTab({ siteId, version }: { siteId: string; version?: unknown }): React.JSX.Element {
  return <div className="nk-tab" data-testid="wc-items"><StoredTable siteIds={[siteId]} version={version} title="Scraped" /></div>
}
