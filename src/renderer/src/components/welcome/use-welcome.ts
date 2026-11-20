import { useEffect } from 'react'
import { create } from 'zustand'
import type { Company } from '../../../../shared/company-contract'
import type { Profile } from '../../../../shared/types'
import { profileKind } from '../../../../shared/contracts/profiles'
import type { CosmosPath } from '../../../../shared/cosmos'
import { useObservatory } from '../../lib/cosmos'
import { usePeople } from '../../lib/people'
import { useWorld } from '../../lib/world'

export type WelcomeStep = 'place' | 'identity' | 'workspace' | 'profile' | 'ai' | 'card' | 'done' | 'finished'
export const STEP_ORDER: readonly Exclude<WelcomeStep, 'finished'>[] = ['place', 'identity', 'workspace', 'profile', 'ai', 'card', 'done']

interface WelcomeUi {
  /** The place was confirmed on the first page (the next page asks for the identity). */
  placeConfirmed: boolean
  /** What the person has picked so far on the first page. Empty at the start: nothing is chosen for them. */
  place: Partial<CosmosPath>
  /** The first profile step is over: created, or skipped for now. */
  profileDone: boolean
  /** What follows the profile step this run: the optional AI key page, the first card page, then the done page. */
  tail: 'ai' | 'card' | 'done' | null
  set: (patch: Partial<Omit<WelcomeUi, 'set'>>) => void
}
export const useWelcomeUi = create<WelcomeUi>((set) => ({ placeConfirmed: false, place: {}, profileDone: false, tail: null, set: (patch) => set(patch) }))

/** The step a new member is on, worked out from what really exists (a person, a working space, a profile). Never from a saved flag, so it resumes where it stopped. */
export function stepOf(s: { hasPerson: boolean; companies: readonly Company[]; profiles: readonly Profile[]; ui: Pick<WelcomeUi, 'placeConfirmed' | 'profileDone' | 'tail'> }): WelcomeStep {
  if (!s.hasPerson) return s.ui.placeConfirmed ? 'identity' : 'place'
  if (s.companies.length === 0) return 'workspace'
  const hasProfile = s.profiles.some((p) => profileKind(p) !== 'observer')
  if (!hasProfile && !s.ui.profileDone) return 'profile'
  return s.ui.tail ?? 'finished'
}

/** What the top bar shows while a new member is still being set up: only what has been chosen or created so far, one thing at a time. Null once the setup is over. */
export interface SetupNav { place: Partial<CosmosPath>; hasPerson: boolean; hasCompany: boolean; hasProfile: boolean }

export function useSetupNav(companies: readonly Company[], profiles: readonly Profile[]): SetupNav | null {
  const step = useWelcomeStep(companies, profiles)
  const place = useWelcomeUi((s) => s.place)
  const hasPerson = usePeople((s) => s.people.some((p) => p.id === s.activeId))
  if (step === 'finished') return null
  return { place, hasPerson, hasCompany: companies.length > 0, hasProfile: profiles.some((p) => profileKind(p) !== 'observer') }
}

export function useWelcomeStep(companies: readonly Company[], profiles: readonly Profile[]): WelcomeStep {
  const hasPerson = usePeople((s) => s.people.some((p) => p.id === s.activeId))
  const loaded = usePeople((s) => s.loaded)
  const ui = useWelcomeUi()
  const elsewhere = useWorld((s) => s.world !== 'earth' || s.space !== 'workspace' || s.switching) // the first-time steps belong to Earthly Being's Working Space only
  const voidPlans = useObservatory((s) => s.view === 'voidplans')
  useEffect(() => { void usePeople.getState().load() }, [])
  // Until the accounts are read, do not flash the welcome page at someone who already has one.
  if (!loaded || voidPlans || elsewhere) return 'finished' // Voids Plans never repeats the first-time steps: the identity is the same, and workspaces, profiles and cards are added one by one
  return stepOf({ hasPerson, companies, profiles, ui })
}
