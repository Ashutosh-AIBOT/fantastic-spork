// @vitest-environment jsdom
import React, { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  MALWARE_TAXONOMY,
  resolveCategoryById,
  totalThreatTypesCount
} from '../../security-scanner/core/taxonomy'
import { ThreatCategoriesGrid } from '../../src/renderer/src/components/smart-ai/person/ThreatCategoriesGrid'
import type { CategoryCatalogItem, MalwareFinding } from '../../src/shared/laptop'

describe('Ticket 15: Taxonomy v2 & ThreatCategoriesGrid', () => {
  afterEach(() => cleanup())

  it('defines 20 categories with >= 100 threat types, >= 2 tools, and >= 1 platform each', () => {
    expect(MALWARE_TAXONOMY).toHaveLength(20)
    expect(totalThreatTypesCount()).toBeGreaterThanOrEqual(100)
    for (const cat of MALWARE_TAXONOMY) {
      expect(cat.tools.length).toBeGreaterThanOrEqual(2)
      expect(cat.platforms.length).toBeGreaterThanOrEqual(1)
    }
  })

  it('resolves all legacy 12 category IDs via aliases', () => {
    const legacyIds = [
      'supply-chain',
      'ide-workspace',
      'ai-llm-mcp',
      'backdoors-c2',
      'infostealers',
      'rootkits',
      'persistence',
      'cryptominers',
      'ransomware-wipers',
      'container-escape',
      'network-dns',
      'obfuscated-corrupt'
    ]
    for (const id of legacyIds) {
      expect(resolveCategoryById(id)).toBeDefined()
    }
  })

  it('renders the 20-tile grid and opens a category sub-page with fixture findings', () => {
    const categories: CategoryCatalogItem[] = MALWARE_TAXONOMY.map((c) => ({
      id: c.id,
      num: c.num,
      title: c.title,
      threatLevel: c.threatLevel,
      threatTypes: [...c.threatTypes],
      tools: c.tools.map((name, i) => ({ name, installed: i === 0, required: true, installHint: '' })),
      agentEscalationTool: c.agentEscalationTool
    }))
    const findings: MalwareFinding[] = [
      {
        id: 'f-1',
        level: 'HIGH',
        categoryId: 'supply-chain-repos',
        categoryTitle: 'Supply-Chain & Package-Manager',
        tool: 'guarddog',
        path: '/tmp/repo/package.json',
        summary: 'Suspicious postinstall script'
      }
    ]
    const onScan = vi.fn()
    const onAskAi = vi.fn()

    function Wrapper(): React.JSX.Element {
      const [selected, setSelected] = useState<string | null>(null)
      return (
        <ThreatCategoriesGrid
          categories={categories}
          findings={findings}
          selectedId={selected}
          onSelect={setSelected}
          onScanCategory={onScan}
          onAskAi={onAskAi}
        />
      )
    }

    render(<Wrapper />)
    expect(screen.getByTestId('threat-categories-grid')).toBeTruthy()
    expect(screen.getAllByRole('button')).toHaveLength(20)

    fireEvent.click(screen.getByTestId('category-tile-supply-chain-repos'))
    expect(screen.getByTestId('category-subpage-supply-chain-repos')).toBeTruthy()
    expect(screen.getByTestId('category-findings-table').textContent).toContain('Suspicious postinstall script')

    fireEvent.click(screen.getByTestId('scan-category-supply-chain-repos'))
    expect(onScan).toHaveBeenCalledWith('supply-chain-repos')
    fireEvent.click(screen.getByTestId('ask-ai-category-supply-chain-repos'))
    expect(onAskAi).toHaveBeenCalledWith('supply-chain-repos')
  })
})
