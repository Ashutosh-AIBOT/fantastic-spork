import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  fallbackTitle?: string
}

interface State {
  hasError: boolean
  error: Error | null
}

export class RootErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('[RootErrorBoundary] Render failure caught:', error, errorInfo.componentStack)
  }

  private handleRecover = (): void => {
    this.setState({ hasError: false, error: null })
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100vh',
            width: '100vw',
            backgroundColor: '#0A0B0E',
            color: '#E2E8F0',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            padding: 24,
            textAlign: 'center'
          }}
        >
          <div style={{ fontSize: 36, marginBottom: 12 }}>🛡️</div>
          <h2 style={{ fontSize: 18, fontWeight: 600, margin: '0 0 8px 0', color: '#F8FAFC' }}>
            {this.props.fallbackTitle ?? 'Screen view recovered safely'}
          </h2>
          <p style={{ fontSize: 13, color: '#94A3B8', maxWidth: 440, margin: '0 0 16px 0', lineHeight: 1.5 }}>
            A view state transition encountered a render mismatch. The app prevented a blank screen.
          </p>
          <button
            type="button"
            onClick={this.handleRecover}
            style={{
              padding: '8px 18px',
              fontSize: 13,
              fontWeight: 500,
              backgroundColor: '#4F46E5',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 6,
              cursor: 'pointer',
              transition: 'background 0.2s'
            }}
          >
            Recover View
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
