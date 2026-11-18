import { beforeEach } from 'vitest'

/** Screen tests start with someone living on Earth who finished the setup, because the working-space buttons show only for a person. A test about the new-member case clears this itself. */
beforeEach(async () => {
  if (typeof window === 'undefined') return
  const { usePeople } = await import('../../src/renderer/src/lib/people')
  const { useWelcomeUi } = await import('../../src/renderer/src/components/welcome/use-welcome')
  useWelcomeUi.setState({ placeConfirmed: true, profileDone: true, tail: null, place: {} })
  usePeople.setState({ people: [{ id: 'test-person', name: 'Test Person', planetId: 'earth', createdAt: '2026-01-01T00:00:00.000Z' }], activeId: 'test-person', loaded: true })
})
