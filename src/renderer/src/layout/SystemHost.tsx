import React from 'react'
import { SystemPage } from '../../../cards-collection/freelancer/renderer'
import { useSystemUi } from '../lib/system-ui'
import { ModalShell } from './ModalShell'

/** The System page. Mount once in the app. */
export function SystemHost(): React.JSX.Element | null {
  const { open, hide, ws, card, setCard } = useSystemUi()
  if (!open) return null
  return (
    <ModalShell title="System" icon="🛰️" subtitle="Domains-Lord" label="System" wide onClose={hide}>
      <SystemPage pick={{ ws, card, setWs: (i) => useSystemUi.setState({ ws: i, card: null }), setCard }} />
    </ModalShell>
  )
}
