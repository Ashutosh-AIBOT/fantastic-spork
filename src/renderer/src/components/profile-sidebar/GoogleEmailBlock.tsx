
import type { SidebarCtx } from './use-profile-sidebar'

export function GoogleEmailBlock({ c }: { c: SidebarCtx }): React.JSX.Element | null {
  const { email, onEmailChange, googleBusy, onAddGoogle, onCancelGoogle, showGoogleEmailInputInSidebar } = c
  return (
    <>
    {showGoogleEmailInputInSidebar ? (
        <div style={{ padding: '6px 10px 4px' }}>
          <label className="field-label" htmlFor="google-email">
            Google email
          </label>
          <input
            id="google-email"
            className="field-input"
            type="email"
            placeholder="name@gmail.com"
            value={email}
            disabled={googleBusy}
            onChange={(e) => onEmailChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onAddGoogle()
            }}
          />
          <button
            type="button"
            className="btn primary block btn-apply"
            disabled={googleBusy}
            onClick={onAddGoogle}
            aria-label="Continue with Google"
          >
            {googleBusy ? 'Signing in…' : 'Continue with Google'}
          </button>
          {googleBusy ? (
            <button type="button" className="btn secondary block" onClick={onCancelGoogle}>
              Cancel sign-in
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
