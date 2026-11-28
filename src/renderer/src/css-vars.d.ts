import 'react'

declare module 'react' {
  interface CSSProperties {
    '--dyn-fg'?: string
    '--dyn-bg'?: string
    '--dyn-bd'?: string
    '--dyn-bdc'?: string
    '--dyn-bt'?: string
    '--dyn-bb'?: string
    '--dyn-bl'?: string
    '--dyn-br'?: string
    '--dyn-sh'?: string
    '--dyn-ac'?: string
  }
}
