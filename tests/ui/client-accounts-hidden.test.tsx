// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

const read = (p: string): string => readFileSync(p, 'utf8')
const F = 'src/cards-collection/freelancer/renderer'

describe('Client Accounts are not part of a project card', () => {
  it('the card sidebar lists only My Accounts', () => {
    const t = read(`${F}/workspace-sidebar/SlackSection.tsx`)
    expect(t).toContain("if (c.key !== 'team') return false")
    expect(t).not.toContain("c.key === 'client'")
  })
  it('the sidebar layout page and the add-accounts window have no Client Accounts section, tab or button', () => {
    expect(read(`${F}/settings/SidebarLayoutTab.tsx`)).not.toContain('sidebar-acc-client-accounts')
    expect(read(`${F}/sidebar-layout.ts`)).not.toContain("'s:client'")
    expect(read(`${F}/CardAddModal.tsx`)).not.toContain("setTab('client')")
    expect(read(`${F}/card-add/WorkspaceList.tsx`)).not.toContain('Client Acc')
  })
})
