import { describe, expect, it } from 'vitest'
import { isSafeExternalUrl } from '../../src/main/external-url'

describe('isSafeExternalUrl', () => {
  it.each(['https://example.com/a?b=1', 'http://example.com', 'mailto:someone@example.com', 'HTTPS://EXAMPLE.COM'])(
    'allows %s', (u) => expect(isSafeExternalUrl(u)).toBe(true))
  it.each([
    'file:///etc/passwd', 'javascript:alert(1)', 'data:text/html,<script>1</script>', 'vscode://open?x=1',
    'smb://host/share', 'ftp://example.com', 'about:blank', '', 'not a url', '//example.com', 'chrome://settings'
  ])('blocks %s', (u) => expect(isSafeExternalUrl(u)).toBe(false))
  it('blocks non-strings without throwing', () => {
    expect(isSafeExternalUrl(undefined as never)).toBe(false)
    expect(isSafeExternalUrl(null as never)).toBe(false)
  })
})
