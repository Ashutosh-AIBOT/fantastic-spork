// Control page slot of the teams suite: the existing control modal, wrapped to match the core `controlPage` contract. `host` is not used yet.
import type { ComponentProps } from 'react'
import type { ControlHost } from '../../../../components/kit'
import { TeamsControlModal } from './TeamsControlModal'

export function TeamsControlPage(props: ComponentProps<typeof TeamsControlModal> & { host: ControlHost }): React.JSX.Element | null {
  const { host: _host, ...rest } = props
  return <TeamsControlModal {...rest} />
}
