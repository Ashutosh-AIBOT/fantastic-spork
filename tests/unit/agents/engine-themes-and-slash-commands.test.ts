import { describe, expect, it, vi } from 'vitest'
import { ENGINE_THEMES, getEngineTheme } from '../../../src/renderer/src/components/agents/engine-themes'
import {
  SLASH_COMMANDS,
  executeLocalSlashCommand,
  matchSlashCommands
} from '../../../src/renderer/src/components/agents/slash-commands'

describe('Engine Themes', () => {
  it('defines distinct themes and emblems for all 4 engines', () => {
    expect(ENGINE_THEMES.xomni.emblem).toBe('🪐')
    expect(ENGINE_THEMES.hermes.emblem).toBe('🪽')
    expect(ENGINE_THEMES.openclaw.emblem).toBe('🦞')
    expect(ENGINE_THEMES.claude.emblem).toBe('🤖')

    expect(ENGINE_THEMES.xomni.accentColor).toBe('var(--accent)')
    expect(ENGINE_THEMES.hermes.accentColor).toBe('var(--info)')
    expect(ENGINE_THEMES.openclaw.accentColor).toBe('var(--danger)')
    expect(ENGINE_THEMES.claude.accentColor).toBe('var(--warning)')
  })

  it('fallback returns xomni theme for unknown engine', () => {
    // @ts-expect-error testing invalid engine
    const t = getEngineTheme('unknown')
    expect(t.name).toBe('Xomni')
  })
})

describe('Slash Commands Registry & Execution', () => {
  it('registers core slash commands including goal, runway, mcp, checkin', () => {
    const names = SLASH_COMMANDS.map((c) => c.name)
    expect(names).toContain('goal')
    expect(names).toContain('runway')
    expect(names).toContain('mcp')
    expect(names).toContain('checkin')
    expect(names).toContain('engine')
    expect(names).toContain('clear')
    expect(names).toContain('help')
  })

  it('matches slash commands by query prefix', () => {
    expect(matchSlashCommands('go')[0]?.name).toBe('goal')
    expect(matchSlashCommands('run')[0]?.name).toBe('runway')
    expect(matchSlashCommands('mc')[0]?.name).toBe('mcp')
    expect(matchSlashCommands('').length).toBe(SLASH_COMMANDS.length)
  })

  it('executes /goal command returning Ashutosh life goal and stages', () => {
    const res = executeLocalSlashCommand('/goal', {
      scope: 'card',
      id: 'test',
      activeEngine: 'xomni'
    })
    expect(res.handled).toBe(true)
    expect(res.reply).toContain('Protect my family')
    expect(res.reply).toContain('5 Stages to Top 1')
  })

  it('executes /runway command with Stage 1 targets', () => {
    const res = executeLocalSlashCommand('/runway', {
      scope: 'card',
      id: 'test',
      activeEngine: 'xomni'
    })
    expect(res.handled).toBe(true)
    expect(res.reply).toContain('$5,000 / month')
    expect(res.reply).toContain('Safety Buffer Goal')
  })

  it('executes /mcp command describing Cosmic Card tools', () => {
    const res = executeLocalSlashCommand('/mcp', {
      scope: 'card',
      id: 'test',
      activeEngine: 'hermes'
    })
    expect(res.handled).toBe(true)
    expect(res.reply).toContain('scripts/cosmic-card-mcp.mjs')
  })

  it('executes /engine to switch engine via callback', () => {
    const onSwitch = vi.fn()
    const res = executeLocalSlashCommand('/engine openclaw', {
      scope: 'card',
      id: 'test',
      activeEngine: 'xomni',
      onSwitchEngine: onSwitch
    })
    expect(res.handled).toBe(true)
    expect(onSwitch).toHaveBeenCalledWith('openclaw')
    expect(res.reply).toContain('**OPENCLAW**')
  })

  it('executes /clear command calling clearMessages', () => {
    const onClear = vi.fn()
    const res = executeLocalSlashCommand('/clear', {
      scope: 'card',
      id: 'test',
      activeEngine: 'xomni',
      clearMessages: onClear
    })
    expect(res.handled).toBe(true)
    expect(onClear).toHaveBeenCalled()
  })
})
