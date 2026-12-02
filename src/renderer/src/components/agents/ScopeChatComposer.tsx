import React, { type RefObject } from 'react'
import type { EngineTheme } from './engine-themes'
import { SlashCommandPopup } from './SlashCommandPopup'
import type { SlashCommand } from './slash-commands'

export function ScopeChatComposer({
  boxRef,
  text,
  busy,
  empty,
  theme,
  matchingCommands,
  slashIndex,
  onInputChange,
  onKeyDown,
  onSubmit,
  onSelectSlash,
  onCloseSlash,
  voiceSlot
}: {
  boxRef: RefObject<HTMLTextAreaElement | null>
  text: string
  busy: boolean
  empty: boolean
  theme: EngineTheme
  matchingCommands: SlashCommand[]
  slashIndex: number
  onInputChange: (val: string) => void
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void
  onSubmit: (e: React.FormEvent) => void
  onSelectSlash: (cmd: SlashCommand) => void
  onCloseSlash: () => void
  voiceSlot?: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="s-9864299d">
      {matchingCommands.length > 0 && (
        <SlashCommandPopup
          commands={matchingCommands}
          selectedIndex={slashIndex}
          accentColor={theme.accentColor}
          onSelect={onSelectSlash}
          onClose={onCloseSlash}
        />
      )}
      <form className="pa-composer u-dyn-bd" onSubmit={onSubmit} style={{ '--dyn-bd': `1px solid ${theme.borderAccent}` }}>
        <textarea
          ref={boxRef}
          rows={1}
          aria-label={`Ask ${theme.name}`}
          value={text}
          placeholder={empty ? theme.placeholder : 'Reply or type / for commands…'}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={onKeyDown}
        />
        {voiceSlot}
        <button
          type="submit"
          className="pa-send u-dyn-bg"
          aria-label="Send"
          disabled={busy || !text.trim()}
          style={{ '--dyn-bg': theme.accentColor }}
        >
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden>
            <path d="M10 16V4m0 0L5 9m5-5 5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </form>
    </div>
  )
}
