import React from 'react'

/** A top-bar button that appears with a short fade instead of popping in (the neighbours still move to make room, but the new button is not a hard flash). */
export function SlotFade({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <div className="cosmic-slot-fade">{children}</div>
}
