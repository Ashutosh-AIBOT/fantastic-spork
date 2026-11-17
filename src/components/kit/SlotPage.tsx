import React from 'react'

export interface SlotPageProps { title: string; intro?: string; children: React.ReactNode }

/** The frame of every suite page opened from the right rail: a title, one line of intro and the body. */
export function SlotPage({ title, intro, children }: SlotPageProps): React.JSX.Element {
  return (
    <section className="slot-page" aria-label={title}>
      <header className="slot-page-head">
        <h4>{title}</h4>
        {intro ? <p>{intro}</p> : null}
      </header>
      {children}
    </section>
  )
}
