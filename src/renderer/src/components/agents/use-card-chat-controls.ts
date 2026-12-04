import { create } from 'zustand'
import type { ChatMode } from '../../lib/chats/chat-mode'
import type { EngineType } from './engine-themes'

interface CardControlsEntry {
  engine: EngineType
  mode: ChatMode
  msgCount: number
  onQuick?: (text: string) => void
}

interface CardChatControlsStore {
  byId: Record<string, CardControlsEntry>
  setEntry: (id: string, patch: Partial<CardControlsEntry>) => void
}

export const useCardChatControls = create<CardChatControlsStore>((set) => ({
  byId: {},
  setEntry: (id, patch) =>
    set((s) => ({
      byId: {
        ...s.byId,
        [id]: {
          ...(s.byId[id] ?? { engine: 'xomni', mode: 'normal', msgCount: 0 }),
          ...patch
        }
      }
    }))
}))
