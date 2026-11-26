import React from 'react'
import type { ActivityPathSegment } from '../../../shared/card-activity'
import type { CardLevelId } from '../../../shared/card-levels'
import { formatErrorStack, maskSecretText } from '../lib/activity/capture'
import { ensureActivityCapture } from '../lib/activity/use-card-activity'

interface Props {
  cardId: string
  level: CardLevelId | 'app'
  path?: ActivityPathSegment[]
  resetKey?: string
  children: React.ReactNode
}

interface State {
  error: Error | null
}

export class CardErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidUpdate(prevProps: Props): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null })
    }
  }

  componentDidCatch(error: Error): void {
    const message = maskSecretText(error.message || 'Render error')
    ensureActivityCapture()?.record({
      kind: 'error',
      cardId: this.props.cardId,
      level: this.props.level,
      path: this.props.path,
      source: { layer: 'ui', method: 'react.errorBoundary' },
      outcome: 'error',
      error: {
        name: error.name || 'Error',
        message,
        stack: formatErrorStack(error.stack)
      },
      detail: message.slice(0, 200)
    })
  }

  render(): React.ReactNode {
    if (!this.state.error) return this.props.children
    const message = maskSecretText(this.state.error.message || 'Unknown error')
    return (
      <div
        data-testid="card-error-boundary"
        role="alert"
        style={{
          margin: 24,
          padding: 18,
          borderRadius: 10,
          background: 'rgba(239,68,68,.1)',
          border: '1px solid rgba(239,68,68,.4)',
          color: '#fecaca',
          display: 'grid',
          gap: 10,
          maxWidth: 640
        }}
      >
        <strong style={{ fontSize: 15 }}>This card hit an error</strong>
        <span style={{ fontSize: 13, fontFamily: 'ui-monospace, monospace', overflowWrap: 'anywhere' }}>{message}</span>
        <div>
          <button
            type="button"
            onClick={() => this.setState({ error: null })}
            style={{
              padding: '6px 14px',
              borderRadius: 6,
              border: '1px solid rgba(254,202,202,.4)',
              background: 'rgba(239,68,68,.2)',
              color: '#fff',
              cursor: 'pointer'
            }}
          >
            Retry
          </button>
        </div>
      </div>
    )
  }
}
