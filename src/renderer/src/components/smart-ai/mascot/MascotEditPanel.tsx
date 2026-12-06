import React from 'react'
import { MASCOT_MAX_SIZE, MASCOT_MIN_SIZE } from './use-mascot-size'

/** The triple-click panel: resize the mascot, or blow it up to fill most of the card's own screen. */
export function MascotEditPanel({
  size,
  isFull,
  onChangeSize,
  onToggleFullScreen,
  onClose
}: {
  size: number
  isFull: boolean
  onChangeSize: (n: number) => void
  onToggleFullScreen: () => void
  onClose: () => void
}): React.JSX.Element {
  return (
    <div className="card-mascot-edit" data-testid="card-mascot-edit" role="dialog" aria-label="Resize the mascot">
      <div className="card-mascot-head">
        <strong>Resize</strong>
        <button type="button" className="card-mascot-close" onClick={onClose} aria-label="Close">×</button>
      </div>
      <input
        type="range"
        min={MASCOT_MIN_SIZE}
        max={MASCOT_MAX_SIZE}
        value={Math.min(size, MASCOT_MAX_SIZE)}
        disabled={isFull}
        onChange={(e) => onChangeSize(Number(e.target.value))}
        aria-label="Mascot size"
        data-testid="card-mascot-size-slider"
      />
      <button
        type="button"
        className={`cosmic-btn-secondary${isFull ? ' is-active' : ''}`}
        onClick={onToggleFullScreen}
        data-testid="card-mascot-fullscreen-toggle"
      >
        {isFull ? '↙ Back to normal size' : '⛶ Fill the screen'}
      </button>
    </div>
  )
}
