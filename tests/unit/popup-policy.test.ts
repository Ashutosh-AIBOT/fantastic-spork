import { describe, expect, it, vi } from 'vitest'
import { isGoogleSignInPopup, websiteTabPopupHandler } from '../../src/main/profiles/popup-policy'

describe('website tab pop-ups', () => {
  it('recognises Google sign-in pop-ups only', () => {
    expect(isGoogleSignInPopup('https://accounts.google.com/o/oauth2/auth?x=1')).toBe(true)
    expect(isGoogleSignInPopup('https://accounts.google.com.evil.com/')).toBe(false)
    expect(isGoogleSignInPopup('https://www.naukri.com/x')).toBe(false)
    expect(isGoogleSignInPopup('not a url')).toBe(false)
  })
  it('allows the Google window and loads anything else in the tab', () => {
    const loadURL = vi.fn()
    const handle = websiteTabPopupHandler({ loadURL } as never)
    expect(handle({ url: 'https://accounts.google.com/o/oauth2/auth' } as never).action).toBe('allow')
    expect(handle({ url: 'https://www.naukri.com/jobs' } as never).action).toBe('deny')
    expect(loadURL).toHaveBeenCalledWith('https://www.naukri.com/jobs')
  })
})
