// Control page slot of the whatsapp suite: the existing control modal, wrapped to match the core `controlPage` contract. `host` is not used yet.
import type { ComponentProps } from 'react'
import type { ControlHost } from '../../../../components/kit'
import { WhatsAppControlModal } from './WhatsAppControlModal'

export function WhatsAppControlPage(props: ComponentProps<typeof WhatsAppControlModal> & { host: ControlHost }): React.JSX.Element | null {
  const { host: _host, ...rest } = props
  return <WhatsAppControlModal {...rest} />
}
