import { AdminLoginOverlay } from './components/AdminLoginOverlay'
import { SuiteControlHost } from './layout/suite-controls'
import { ProjectCardLogsModal } from '../../cards-collection/freelancer/renderer'


import { useApp } from './app/use-app'
import { AppTopbar } from './app/AppTopbar'
import { AppBody } from './app/AppBody'
import { AppModals } from './app/AppModals'

function App(): React.JSX.Element {
  const c = useApp()
  const { showProjectCardLogsModal, setShowProjectCardLogsModal, adminReady, adminAuthenticated, setAdminAuthenticated, adminConfigured, adminEnvPathHint, toast, setToast, activeCardProject, resolvedActiveCardProject } = c
  if (!adminReady) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[var(--bg)] text-[var(--text-secondary)] text-sm font-sans select-none">
        <div className="flex items-center gap-3 bg-[var(--surface-1)] px-5 py-3 rounded-xl border border-[var(--border)] shadow-[var(--shadow-lg)]">
          <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
          <span className="font-medium tracking-wide">Starting Cosmic Browser...</span>
        </div>
      </div>
    )
  }

  if (!adminAuthenticated) {
    return (
      <AdminLoginOverlay
        configured={adminConfigured}
        envPathHint={adminEnvPathHint}
        onSuccess={() => setAdminAuthenticated(true)}
      />
    )
  }

  return (
    <>
      <div className="app-shell flex flex-col w-screen h-screen overflow-hidden bg-[var(--bg)]">
        <AppTopbar c={c} />

        <AppBody c={c} />
      </div>

      <AppModals c={c} />

      <ProjectCardLogsModal
        open={showProjectCardLogsModal}
        onClose={() => setShowProjectCardLogsModal(false)}
        projectId={resolvedActiveCardProject?.id || activeCardProject?.id}
        projectName={resolvedActiveCardProject?.name || activeCardProject?.name}
      />

      <SuiteControlHost />
      {toast ? (
        <div
          className="app-toast"
          role="status"
          onClick={() => setToast(null)}
          title="Click to dismiss"
        >
          <span className="app-toast-text">{toast}</span>
          <button
            type="button"
            className="app-toast-close"
            onClick={(e) => {
              e.stopPropagation()
              setToast(null)
            }}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      ) : null}
    </>
  )
}

export default App
