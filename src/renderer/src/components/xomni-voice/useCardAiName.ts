import { useEffect, useState } from 'react'
import { CARD_AI_NAME_EVENT, resolveCardAiName } from '../../../../shared/card-ai-names'
import type { CardLevelId } from '../../../../shared/card-levels'

/** Live-updating AI assistant name for the active card level (with optional custom user rename). */
export function useCardAiName(cardId?: string, level?: CardLevelId | 'app'): string {
  const [name, setName] = useState(() => resolveCardAiName({ cardId, level }))

  useEffect(() => {
    setName(resolveCardAiName({ cardId, level }))
    const onChange = (): void => setName(resolveCardAiName({ cardId, level }))
    window.addEventListener(CARD_AI_NAME_EVENT, onChange)
    return () => window.removeEventListener(CARD_AI_NAME_EVENT, onChange)
  }, [cardId, level])

  return name
}

