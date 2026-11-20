import { useEffect, useMemo } from 'react'
import { create } from 'zustand'
import type { BaseAppPresetItem } from '../../../shared/base-app-presets'

export interface CardSite { id: string; name: string; url: string; on: boolean }

/** The number of the domain a system card is about: `sys-003-news` is domain 3. */
export const domainOfSystemCard = (id: string): number => Number(/^sys-(\d+)-/.exec(id)?.[1] ?? 0)

interface Store { byCard: Record<string, CardSite[]> }
const useStore = create<Store>(() => ({ byCard: {} }))

/** Reads a Domain Scrapper card's websites again (after it was opened or after a switch in Add Power). */
export async function refreshCardWebsites(projectId: string): Promise<void> {
  try {
    const r = await window.api.collections.scrapingSites({ projectId, domain: domainOfSystemCard(projectId) })
    if (r.ok) useStore.setState((s) => ({ byCard: { ...s.byCard, [projectId]: r.value.map((x) => ({ id: x.id, name: x.name, url: x.url ?? `https://${x.host}`, on: x.on })) } }))
  } catch { /* the tabs stay as they were */ }
}

/** The websites of a Domain Scrapper card that are on, in order: they are its tabs. Empty for every other card. */
export function useCardWebsites(projectId: string, system: boolean): CardSite[] {
  const all = useStore((s) => s.byCard[projectId])
  useEffect(() => { if (system && !all) void refreshCardWebsites(projectId) }, [projectId, system, all])
  return system ? (all ?? []).filter((x) => x.on) : []
}

/** The address of one website tab of a card (for the page and the top bar). */
export const cardWebsite = (projectId: string, siteId: string): CardSite | undefined => useStore.getState().byCard[projectId]?.find((x) => x.id === siteId)

/** A website of a card as a link tab, like the presets of other cards (`c:preset:site:<id>`). */
export const sitePreset = (x: CardSite): BaseAppPresetItem => ({ id: `site:${x.id}`, name: x.name, type: 'link', url: x.url, icon: '🌐' })

/** The tabs of the Domain Scrapper cards among the given ids (loaded when first needed): a function from a card id to its website tabs. */
export function useWebsiteTabs(ids: readonly string[]): (id: string) => BaseAppPresetItem[] {
  const byCard = useStore((s) => s.byCard)
  const key = ids.filter((i) => i.startsWith('sys-')).join(',')
  useEffect(() => { for (const id of key ? key.split(',') : []) if (!useStore.getState().byCard[id]) void refreshCardWebsites(id) }, [key])
  return (id) => (byCard[id] ?? []).filter((x) => x.on).map(sitePreset)
}

/** The website tabs of one card (stable between renders until its websites change). */
export function useSiteTabs(id: string | undefined): BaseAppPresetItem[] {
  const sites = useStore((s) => (id ? s.byCard[id] : undefined))
  useEffect(() => { if (id?.startsWith('sys-') && !useStore.getState().byCard[id]) void refreshCardWebsites(id) }, [id])
  return useMemo(() => (sites ?? []).filter((x) => x.on).map(sitePreset), [sites])
}
