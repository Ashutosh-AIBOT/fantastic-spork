import React from 'react'

export interface Fact { label: string; value: React.ReactNode; note?: string }

/** A short list of facts: a name, its value and an optional one-line note. For pages that explain what a suite does. */
export function FactTable({ rows, caption }: { rows: readonly Fact[]; caption?: string }): React.JSX.Element {
  return (
    <table className="slot-facts">
      {caption ? <caption>{caption}</caption> : null}
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <th scope="row">{r.label}</th>
            <td>{r.value}{r.note ? <small>{r.note}</small> : null}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
