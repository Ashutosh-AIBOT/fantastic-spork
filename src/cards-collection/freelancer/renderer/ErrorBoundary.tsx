import type React from 'react'
import { Component } from 'react'

interface Props {
  children: React.ReactNode
  fallback?: (error: Error, retry: () => void) => React.ReactElement
  label?: string
}

interface State {
  error: Error | null
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error(`[ErrorBoundary:${this.props.label ?? 'unknown'}]`, error, info.componentStack)
  }

  retry = (): void => {
    this.setState({ error: null })
  }

  render(): React.ReactNode {
    if (this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback(this.state.error, this.retry)
      }
      return (
        <div className="dash-error-boundary">
          <p className="dash-error-boundary-title">This section could not be rendered</p>
          <p className="dash-error-boundary-msg">{this.state.error.message}</p>
          <button type="button" className="dash-error-boundary-btn" onClick={this.retry}>
            Retry
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
