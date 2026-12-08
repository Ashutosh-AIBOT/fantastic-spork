import React, { useEffect, useRef, useState } from 'react'
import type { AgentAnswer, AgentScope, AgentStep } from '../../../../shared/contracts/collections'
import { AgentStyles } from './AgentStyles'
import { getEngineTheme, type EngineType } from './engine-themes'
import { executeLocalSlashCommand, matchSlashCommands, type SlashCommand } from './slash-commands'
import { ScopeChatComposer } from './ScopeChatComposer'
import { ChatMessageThread, type ChatMsg } from './ChatMessageThread'
import { CHAT_SAVED, engineUnavailable, readEngine, saveEngine } from './engine-chat'
import { convKey, getConv, saveConv } from '../../lib/chats/conversations'
import { useWebCompanionSync } from '../xomni-voice/useWebCompanionSync'
import { measure } from '../../lib/metrics/xomni-metrics'
import { useModeJobs } from './use-mode-jobs'
import { useAutoSystemDayChat } from './use-auto-system-day-chat'
import { chatHistory } from './chat-history'
import { markInterrupted } from '../../lib/chats/jobs'
import { formatHint, readFormat } from '../../lib/chats/chat-format'
import { readMode, type ChatMode } from '../../lib/chats/chat-mode'
import { useAiMode, useAnswerMode } from './use-answer-mode'
import { useCardChatControls } from './use-card-chat-controls'
import { parseSlash } from '../../../../shared/answer-modes'
import { useCurrentCard } from '../../lib/activity/use-card-activity'
import { XomniVoiceControls } from '../xomni-voice/XomniVoiceControls'
import { applyVoiceStreamUpdate, voiceReplyPatch } from '../xomni-voice/voice-chat-sync'
import { useCardAiName } from '../xomni-voice/useCardAiName'

const NONE: ChatMsg[] = []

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
  initialEngine = 'xomni',
  mode: modeProp,
  onMode: _onMode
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
  mode?: ChatMode // set when the page owns the mode (its chat list follows it); otherwise the chat keeps its own
  onMode?: (m: ChatMode) => void
}): React.JSX.Element {
  const ctrlEngine = useCardChatControls((s) => s.byId[id]?.engine)
  const setCtrlEntry = useCardChatControls((s) => s.setEntry)
  const [ownEngine, setEngineState] = useState<EngineType>(() => readEngine(id, initialEngine))
  useEffect(() => { setEngineState(readEngine(id, initialEngine)) }, [id, initialEngine])
  const engine = ctrlEngine ?? ownEngine
  const setEngine = (e: EngineType): void => { setEngineState(e); saveEngine(id, e); setCtrlEntry(id, { engine: e }) }
  const card = useCurrentCard((st) => st.ctx)
  // One conversation holds many messages, from any agent (each message shows which one answered); it is saved as it grows.
  const ck = convKey(scope, id)
  const key = `${ck}|${session}`
  const stored = (): ChatMsg[] | undefined => { const m = getConv(ck, session)?.msgs; return m ? (markInterrupted(m) as ChatMsg[]) : undefined }
  const seeded = (): ChatMsg[] => (seed ? [{ id: 1, mine: true, text: seed.question ?? '' }, seed.engine ? { id: 2, mine: false, text: seed.answer, ai: seed.engine } : { id: 2, mine: false, text: seed.answer, ai: seed.ai, answer: seed }] : NONE)
  const [messages, setMessages] = useState<ChatMsg[]>(stored() ?? seeded())
  const [text, setText] = useState('')
  const [chosen, setChosen] = useAnswerMode(scope, id)
  const aiMode = useAiMode(messages.length)
  const [busy, setBusy] = useState(false)
  const [ownMode] = useState<ChatMode>(() => readMode(id))
  const mode = modeProp ?? ownMode
  useEffect(() => { setCtrlEntry(id, { engine, mode, msgCount: messages.length, onQuick: (q) => void send(q) }) }, [id, engine, mode, messages.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const runJob = useModeJobs({ scope, id, session, engine, card: card.cardId === 'app' ? undefined : { cardId: card.cardId, level: card.level, label: card.label, ...(card.cardType ? { cardType: card.cardType } : {}) }, setMessages, history: () => chatHistory(messages), format: () => formatHint(readFormat(id)) })
  useAutoSystemDayChat(ck, card.cardId)
  const [slashQuery, setSlashQuery] = useState<string | null>(null)
  const [slashIndex, setSlashIndex] = useState(0)
  const baseTheme = getEngineTheme(engine)
  const aiName = useCardAiName(card.cardId === 'app' ? id : card.cardId, card.level)
  const theme = engine === 'xomni' ? { ...baseTheme, name: aiName, title: aiName } : baseTheme
  const liveTurnMap = useRef(new Map<string, number>())
  const voiceSlot = <XomniVoiceControls cardId={card.cardId === 'app' ? undefined : card.cardId} cardLabel={card.label} cardLevel={card.level} aiName={aiName} mode={mode} history={() => messages.slice(-6).map((m) => ({ role: m.mine ? 'user' as const : 'assistant' as const, content: m.text }))} onGreet={(text) => setMessages((l) => [...l, { id: (l.at(-1)?.id ?? 0) + 1, mine: false, text, ai: engine }])} onStreamUpdate={(tid, kind, t) => applyVoiceStreamUpdate(liveTurnMap, setMessages, engine, tid, kind, t, mode)} onTurn={(r) => { if (!liveTurnMap.current.size) { const patch = voiceReplyPatch(mode, r.reply); setMessages((l) => [...l, { id: (l.at(-1)?.id ?? 0) + 1, mine: true, text: `🎙️ ${r.transcript}` }, { id: (l.at(-1)?.id ?? 0) + 2, mine: false, text: patch.text, ai: engine, ...(patch.job ? { job: patch.job } : {}) }]) } }} />
  const end = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const m = stored() ?? seeded()
    setMessages(m)
    onActive?.(m.findLast((x) => x.answer)?.answer ?? null)
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  // Every change of the conversation is saved, so it is still there after a restart and in the chat list.
  useEffect(() => { if (messages.length && messages.length !== (stored()?.length ?? -1)) { saveConv(ck, session, messages, undefined, mode); window.dispatchEvent(new Event(CHAT_SAVED)) } }, [messages]) // eslint-disable-line react-hooks/exhaustive-deps

  useWebCompanionSync(ck, session, setMessages)

  useEffect(() => {
    end.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' })
  }, [messages.length, busy])

  useEffect(() => {
    const t = box.current
    if (!t) return
    t.style.height = 'auto'
    t.style.height = `${Math.min(t.scrollHeight, 180)}px`
  }, [text])

  useEffect(() => {
    const onSend = (e: Event): void => {
      const d = (e as CustomEvent<string>).detail
      if (typeof d !== 'string') return
      const execute = d.startsWith('Approved')
      if (execute) setChosen({ mode: 'fast' })
      void send(d, { execute })
    }
    const onPre = (e: Event): void => { const d = (e as CustomEvent<string>).detail; if (typeof d === 'string') setText(d) }
    window.addEventListener('cosmic:chat-quick-send', onSend); window.addEventListener('cosmic:chat-prefill', onPre)
    return () => { window.removeEventListener('cosmic:chat-quick-send', onSend); window.removeEventListener('cosmic:chat-prefill', onPre) }
  })

  const push = (m: Omit<ChatMsg, 'id'>): void => setMessages((list) => [...list, { ...m, id: (list.at(-1)?.id ?? 0) + 1 }])

  const send = async (q: string, opts?: { execute?: boolean }): Promise<void> => {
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
      clearMessages: () => { setMessages([]); saveConv(ck, session, []) },
      onSwitchEngine: (e) => setEngine(e)
    })

    if (local.handled) {
      push({ mine: true, text: message })
      if (local.reply) push({ mine: false, text: local.reply, ai: engine })
      return
    }

    if (mode !== 'normal' && !opts?.execute) { runJob(mode, message); return } // Goals / System: a background job, unless executing an approved plan

    push({ mine: true, text: message })
    setBusy(true)
    onResult?.(null)

    try {
      const unavailable = engineUnavailable(engine)
      if (unavailable) {
        push({ mine: false, text: unavailable, ai: engine })
      } else if (engine === 'openclaw' || engine === 'hermes' || engine === 'claude' || engine === 'agy') {
        const r = await measure({ cardId: card.cardId, mode: 'normal', engine }, () => window.api.collections.agentBridgeAskEngine({ engine, message: `${formatHint(readFormat(id))}\n${message}`.trim(), history: chatHistory(messages), card: card.cardId === 'app' ? undefined : { cardId: card.cardId, level: card.level, label: card.label, ...(card.cardType ? { cardType: card.cardType } : {}) } }), (x) => (x.ok ? x.value : ''))
        push({ mine: false, text: r.ok ? r.value : `[${theme.name}] Error: ${r.error}`, ai: engine, ms: r.ms })
        window.dispatchEvent(new Event(CHAT_SAVED))
      } else {
        const r = await measure({ cardId: card.cardId, mode: 'normal', engine: 'xomni' }, () => window.api.collections.agentAsk({ scope, id, message, mode: asMode, ...(sl.budgetSec ?? chosen.budgetSec ? { budgetSec: sl.budgetSec ?? chosen.budgetSec ?? undefined } : {}), ...(sl.toolHint ? { toolHint: sl.toolHint } : {}) }), (x) => (x.ok ? x.value.answer : ''))
        if (r.ok) {
          const v: AgentAnswer = r.value
          onResult?.(v.steps)
          onActive?.(v)
          push({ mine: false, text: v.answer, ai: v.ai, answer: v, ms: r.ms })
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
    if (match) { setSlashQuery(match[1] || ''); setSlashIndex(0) } else setSlashQuery(null)
  }

  const matchingCommands = slashQuery !== null ? matchSlashCommands(slashQuery) : []

  const handleSelectSlash = (cmd: SlashCommand): void => {
    if (cmd.syntax.includes('<')) { setText(`${cmd.syntax.split('<')[0]}`); setSlashQuery(null); box.current?.focus() }
    else void send(cmd.syntax)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>): void => {
    if (matchingCommands.length > 0) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setSlashIndex((i) => (i + 1) % matchingCommands.length); return }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSlashIndex((i) => (i - 1 + matchingCommands.length) % matchingCommands.length); return }
      if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey) { e.preventDefault(); handleSelectSlash(matchingCommands[slashIndex] ?? matchingCommands[0]); return }
      if (e.key === 'Escape') { e.preventDefault(); setSlashQuery(null); return }
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text) }
  }

  const empty = messages.length === 0 && !busy

  return (
    <section aria-label={theme.name} data-testid="scope-agent-chat" className="pa-chat pa-root">
      <AgentStyles />
      {empty ? (
        <div className="pa-hello">
          <div
            className="pa-mark big u-dyn-sh u-dyn-bd u-s1"
            aria-hidden
            style={{ fontSize: 34, '--dyn-sh': theme.glowAura, '--dyn-bd': `2px solid ${theme.accentColor}`, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 64, height: 64, margin: '0 auto 12px' }}
          >
            {theme.emblem}
          </div>
          <h3 className="u-text s-a00a40e4">{theme.title}</h3>
          <p className="u-muted s-6c759f91">
            {scope === 'card' ? theme.hint : initialHint || theme.hint}
          </p>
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
            voiceSlot={voiceSlot}
          />
          <div className="pa-sugg">{suggestions.map((s) => <button key={s} type="button" onClick={() => void send(s)}>{s}</button>)}</div>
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
              voiceSlot={voiceSlot}
            />
          </div>
        </>
      )}
    </section>
  )
}
