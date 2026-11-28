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
          className="u-bg u-text s-0d8751d3"
        >
          <div className="s-4ed2cce1">🛡️</div>
          <h2 className="u-text s-9cfbf3d4">
            {this.props.fallbackTitle ?? 'Screen view recovered safely'}
          </h2>
          <p className="u-muted s-91b9de5a">
            A view state transition encountered a render mismatch. The app prevented a blank screen.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={this.handleRecover}
          >
            Recover View
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
