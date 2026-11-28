import React, { useEffect, useRef, useState } from 'react'
import type { AgentAnswer, AgentScope, AgentStep } from '../../../../shared/contracts/collections'
import { AgentStyles } from './AgentStyles'
import { getEngineTheme, type EngineType } from './engine-themes'
import { executeLocalSlashCommand, matchSlashCommands, type SlashCommand } from './slash-commands'
import { EngineSwitcher } from './EngineSwitcher'
import { AiModeBar } from '../ai-settings'
import { ScopeChatComposer } from './ScopeChatComposer'
import { ChatMessageThread, type ChatMsg } from './ChatMessageThread'
import { engineTurns, engineUnavailable, readEngine, saveEngine } from './engine-chat'
import { ModeBar } from './ModeBar'
import { useAiMode, useAnswerMode } from './use-answer-mode'
import { parseSlash } from '../../../../shared/answer-modes'
import { useCurrentCard } from '../../lib/activity/use-card-activity'

const NONE: ChatMsg[] = []
const kept = new Map<string, ChatMsg[]>()

/** A chat with the agent of one card, profile, workspace or planet, supporting dynamic engine theming and slash commands. */
export function ScopeAgentChat({
  scope,
  id,
  hint: initialHint,
  suggestions = [],
  onResult,
  session = '0',
  seed,
  onActive,
  initialEngine = 'xomni'
}: {
  scope: AgentScope
  id: string
  title: string
  hint?: string
  suggestions?: string[]
  onResult?: (steps: AgentStep[] | null) => void
  session?: string
  seed?: AgentAnswer | null
  onActive?: (a: AgentAnswer | null) => void
  initialEngine?: EngineType
}): React.JSX.Element {
  const [engine, setEngineState] = useState<EngineType>(() => readEngine(id, initialEngine))
  useEffect(() => { setEngineState(readEngine(id, initialEngine)) }, [id, initialEngine])
  const setEngine = (e: EngineType): void => { setEngineState(e); saveEngine(id, e) }
  const card = useCurrentCard((st) => st.ctx)
  // One conversation per card AND per agent: switching agent never mixes their turns.
  const key = `${scope}|${id}|${session}|${engine}`
  const seeded = (): ChatMsg[] => (seed ? [{ id: 1, mine: true, text: seed.question ?? '' }, { id: 2, mine: false, text: seed.answer, ai: seed.ai, answer: seed }] : NONE)
  const [messages, setMessages] = useState<ChatMsg[]>(kept.get(key) ?? seeded())
  const [text, setText] = useState('')
  const [chosen, setChosen] = useAnswerMode(scope, id)
  const aiMode = useAiMode(messages.length)
  const [busy, setBusy] = useState(false)
  const [slashQuery, setSlashQuery] = useState<string | null>(null)
  const [slashIndex, setSlashIndex] = useState(0)

  const theme = getEngineTheme(engine)
  const end = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const m = kept.get(key) ?? seeded()
    setMessages(m)
    onActive?.(m.findLast((x) => x.answer)?.answer ?? null)
    // OpenClaw / Hermes: rebuild this card's earlier turns with that agent from the card's own log.
    if (m.length || (engine !== 'openclaw' && engine !== 'hermes' && engine !== 'claude') || card.cardId === 'app') return
    let live = true
    void window.api?.collections?.activityRead?.({ cardId: card.cardId, kinds: ['agent'], limit: 400 }).then((r) => {
      if (!live || !r?.ok) return
      const turns = engineTurns(r.value, engine).slice(-20)
      if (!turns.length || kept.get(key)?.length) return
      const restored = turns.flatMap((tn, i): ChatMsg[] => [{ id: i * 2 + 1, mine: true, text: tn.question }, { id: i * 2 + 2, mine: false, text: tn.answer, ai: engine }])
      kept.set(key, restored); setMessages(restored)
    }).catch(() => undefined)
    return () => { live = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    end.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' })
  }, [messages.length, busy])

  useEffect(() => {
    const t = box.current
    if (!t) return
    t.style.height = 'auto'
    t.style.height = `${Math.min(t.scrollHeight, 180)}px`
  }, [text])

  const push = (m: Omit<ChatMsg, 'id'>): void => setMessages((list) => {
    const next = [...list, { ...m, id: (list.at(-1)?.id ?? 0) + 1 }]
    kept.set(key, next)
    return next
  })

  const send = async (q: string): Promise<void> => {
    let message = q.trim()
    if (!message || busy) return
    setText('')
    setSlashQuery(null)
    // /fast /toolkit /deep /timeline /budget /api /mcp <question>: a bare one only sets the chip; with a question it sets the chip and asks.
    const sl = parseSlash(message); const asMode = sl.mode ?? chosen.mode
    if ((sl.mode || sl.budgetSec) && !(sl.toolHint && !sl.rest)) {
      setChosen({ mode: asMode, budgetSec: sl.budgetSec ?? (sl.mode ? null : chosen.budgetSec) })
      if (!sl.rest) return
      message = sl.rest
    }

    // Check for local slash command execution
    const local = executeLocalSlashCommand(message, {
      scope,
      id,
      activeEngine: engine,
      clearMessages: () => { setMessages([]); kept.set(key, []) },
      onSwitchEngine: (e) => setEngine(e)
    })

    if (local.handled) {
      push({ mine: true, text: message })
      if (local.reply) push({ mine: false, text: local.reply, ai: engine })
      return
    }

    push({ mine: true, text: message })
    setBusy(true)
    onResult?.(null)

    try {
      const unavailable = engineUnavailable(engine)
      if (unavailable) {
        push({ mine: false, text: unavailable, ai: engine })
      } else if (engine === 'openclaw' || engine === 'hermes' || engine === 'claude') {
        const r = await window.api.collections.agentBridgeAskEngine({ engine, message, card: card.cardId === 'app' ? undefined : { cardId: card.cardId, level: card.level, label: card.label } })
        push({ mine: false, text: r.ok ? r.value : `[${theme.name}] Error: ${r.error}`, ai: engine })
      } else {
        const r = await window.api.collections.agentAsk({ scope, id, message, mode: asMode, ...(sl.budgetSec ?? chosen.budgetSec ? { budgetSec: sl.budgetSec ?? chosen.budgetSec ?? undefined } : {}), ...(sl.toolHint ? { toolHint: sl.toolHint } : {}) })
        if (r.ok) {
          const v: AgentAnswer = r.value
          onResult?.(v.steps)
          onActive?.(v)
          push({ mine: false, text: v.answer, ai: v.ai, answer: v })
        } else {
          onResult?.([])
          push({ mine: false, text: `I could not answer: ${r.error}`, ai: engine })
        }
      }
    } catch (e) {
      onResult?.([])
      push({ mine: false, text: `I could not answer: ${e instanceof Error ? e.message : String(e)}`, ai: engine })
    } finally {
      setBusy(false)
    }
  }

  const handleInputChange = (val: string): void => {
    setText(val)
    const match = val.match(/(?:^|\s)\/([a-zA-Z0-9_-]*)$/)
    if (match) {
      setSlashQuery(match[1] || '')
      setSlashIndex(0)
    } else {
      setSlashQuery(null)
    }
  }

  const matchingCommands = slashQuery !== null ? matchSlashCommands(slashQuery) : []

  const handleSelectSlash = (cmd: SlashCommand): void => {
    if (cmd.syntax.includes('<')) {
      setText(`${cmd.syntax.split('<')[0]}`)
      setSlashQuery(null)
      box.current?.focus()
    } else {
      void send(cmd.syntax)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (matchingCommands.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSlashIndex((i) => (i + 1) % matchingCommands.length)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSlashIndex((i) => (i - 1 + matchingCommands.length) % matchingCommands.length)
        return
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        if (!e.shiftKey) {
          e.preventDefault()
          handleSelectSlash(matchingCommands[slashIndex] ?? matchingCommands[0])
          return
        }
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        setSlashQuery(null)
        return
      }
    }

    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      void send(text)
    }
  }

  const empty = messages.length === 0 && !busy

  return (
    <section aria-label={theme.name} data-testid="scope-agent-chat" className="pa-chat pa-root">
      <AgentStyles />
      {empty ? (
        <div className="pa-hello">
          <div
            className="pa-mark big"
            aria-hidden
            style={{
              fontSize: 34,
              boxShadow: theme.glowAura,
              border: `2px solid ${theme.accentColor}`,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 64,
              height: 64,
              background: 'var(--surface-1)',
              margin: '0 auto 12px'
            }}
          >
            {theme.emblem}
          </div>
          <h3 style={{ fontFamily: 'var(--font-title)', fontSize: 22, fontWeight: 700, color: 'var(--text)', margin: '0 0 6px' }}>{theme.title}</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: '0 0 12px', maxWidth: 440 }}>
            {scope === 'card' ? theme.hint : initialHint || theme.hint}
          </p>
          <EngineSwitcher currentEngine={engine} onSelectEngine={(e) => setEngine(e)} />
          {engine === 'xomni' && <AiModeBar refreshKey={messages.length} />}
          {engine === 'xomni' && <ModeBar mode={chosen.mode} budgetSec={chosen.budgetSec} aiMode={aiMode} onChange={(m) => setChosen({ mode: m, budgetSec: null })} />}
          <ScopeChatComposer
            boxRef={box}
            text={text}
            busy={busy}
            empty={empty}
            theme={theme}
            matchingCommands={matchingCommands}
            slashIndex={slashIndex}
            onInputChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onSubmit={(e) => { e.preventDefault(); void send(text) }}
            onSelectSlash={handleSelectSlash}
            onCloseSlash={() => setSlashQuery(null)}
          />
          <div className="pa-sugg">
            {suggestions.map((s) => (
              <button key={s} type="button" onClick={() => void send(s)}>
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <ChatMessageThread
            messages={messages}
            busy={busy}
            theme={theme}
            scope={scope}
            agentId={id}
            endRef={end}
            onActive={onActive}
            onResearchDeeper={aiMode === 'local' ? undefined : () => setChosen({ mode: 'deep', budgetSec: null })}
          />
          <div className="pa-dock">
            <EngineSwitcher currentEngine={engine} onSelectEngine={(e) => setEngine(e)} />
            {engine === 'xomni' && <AiModeBar refreshKey={messages.length} />}
            {engine === 'xomni' && <ModeBar mode={chosen.mode} budgetSec={chosen.budgetSec} aiMode={aiMode} onChange={(m) => setChosen({ mode: m, budgetSec: null })} />}
            <ScopeChatComposer
              boxRef={box}
              text={text}
              busy={busy}
              empty={empty}
              theme={theme}
              matchingCommands={matchingCommands}
              slashIndex={slashIndex}
              onInputChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onSubmit={(e) => { e.preventDefault(); void send(text) }}
              onSelectSlash={handleSelectSlash}
              onCloseSlash={() => setSlashQuery(null)}
            />
          </div>
        </>
      )}
    </section>
  )
}
