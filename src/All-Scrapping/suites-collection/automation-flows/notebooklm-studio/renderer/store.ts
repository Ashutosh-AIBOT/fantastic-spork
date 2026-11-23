import { create } from 'zustand'
import { defaultOptions, instructionsFor } from '../shared/recipes'
import { newId } from '../shared/plan'
import type { Job, JobStatus, Notebook, OutputKind, Source, SourceKind, StudioData } from '../shared/types'

const key = (projectId: string): string => `cosmic:notebooklm:${projectId}`
const EMPTY: StudioData = { notebooks: [], jobs: [] }
function read(projectId: string): StudioData { try { const v = JSON.parse(localStorage.getItem(key(projectId)) ?? 'null') as StudioData | null; return v && Array.isArray(v.notebooks) && Array.isArray(v.jobs) ? v : EMPTY } catch { return EMPTY } }
const KIND_OF = (v: string): SourceKind => (/youtu\.?be/i.test(v) ? 'youtube' : /^https?:\/\/(docs|drive)\.google\.com/i.test(v) ? 'drive' : /^https?:\/\//i.test(v) ? 'url' : 'text')

interface Studio {
  projectId: string; data: StudioData; selected: string | null
  load: (projectId: string) => void; select: (id: string | null) => void
  addNotebook: (f: Partial<Pick<Notebook, 'name' | 'topic' | 'audience' | 'url' | 'language'>>) => string
  updateNotebook: (id: string, patch: Partial<Notebook>) => void; removeNotebook: (id: string) => void
  addSources: (notebookId: string, text: string, note?: string) => number
  updateSource: (notebookId: string, id: string, patch: Partial<Source>) => void; removeSource: (notebookId: string, id: string) => void
  addJob: (notebookId: string, output: OutputKind, options?: Record<string, string>) => string
  updateJob: (id: string, patch: Partial<Job>) => void; setStatus: (id: string, status: JobStatus) => void; removeJob: (id: string) => void
}

/** The studio of one card: its notebooks, source packs and production jobs, kept on this computer per card (changes are saved at once). */
export const useStudio = create<Studio>((set, get) => {
  const commit = (fn: (d: StudioData) => StudioData): void => { const data = fn(get().data); set({ data }); try { localStorage.setItem(key(get().projectId), JSON.stringify(data)) } catch { /* only a convenience */ } }
  return {
    projectId: '', data: EMPTY, selected: null,
    load: (projectId) => { const data = read(projectId); set({ projectId, data, selected: data.notebooks[0]?.id ?? null }) },
    select: (selected) => set({ selected }),
    addNotebook: (f) => { const id = newId('nb'); commit((d) => ({ ...d, notebooks: [...d.notebooks, { id, name: (f.name ?? '').trim() || `Notebook ${d.notebooks.length + 1}`, topic: f.topic ?? '', audience: f.audience ?? '', url: f.url ?? '', language: f.language ?? 'English', sources: [], createdAt: Date.now() }] })); set({ selected: id }); return id },
    updateNotebook: (id, patch) => commit((d) => ({ ...d, notebooks: d.notebooks.map((n) => (n.id === id ? { ...n, ...patch } : n)) })),
    removeNotebook: (id) => { commit((d) => ({ notebooks: d.notebooks.filter((n) => n.id !== id), jobs: d.jobs.filter((j) => j.notebookId !== id) })); if (get().selected === id) set({ selected: get().data.notebooks[0]?.id ?? null }) },
    addSources: (notebookId, text, note = '') => {
      const lines = [...new Set(text.split('\n').map((l) => l.trim()).filter(Boolean))]; let added = 0
      commit((d) => ({ ...d, notebooks: d.notebooks.map((n) => { if (n.id !== notebookId) return n; const have = new Set(n.sources.map((s) => s.value)); const fresh = lines.filter((l) => !have.has(l)).map((value): Source => ({ id: newId('s'), kind: KIND_OF(value), value, note, added: false })); added = fresh.length; return { ...n, sources: [...n.sources, ...fresh] } }) }))
      return added
    },
    updateSource: (nb, id, patch) => commit((d) => ({ ...d, notebooks: d.notebooks.map((n) => (n.id === nb ? { ...n, sources: n.sources.map((s) => (s.id === id ? { ...s, ...patch } : s)) } : n)) })),
    removeSource: (nb, id) => commit((d) => ({ ...d, notebooks: d.notebooks.map((n) => (n.id === nb ? { ...n, sources: n.sources.filter((s) => s.id !== id) } : n)) })),
    addJob: (notebookId, output, options) => {
      const nb = get().data.notebooks.find((n) => n.id === notebookId); const id = newId('job'); const opts = { ...defaultOptions(output, nb?.language), ...(options ?? {}) }
      if (nb?.audience && 'audience' in opts && !opts.audience) opts.audience = nb.audience
      commit((d) => ({ ...d, jobs: [...d.jobs, { id, notebookId, output, options: opts, instructions: instructionsFor(output, opts, nb?.topic ?? ''), status: 'planned', resultUrl: '', note: '', createdAt: Date.now(), updatedAt: Date.now() }] })); return id
    },
    updateJob: (id, patch) => commit((d) => ({ ...d, jobs: d.jobs.map((j) => (j.id === id ? { ...j, ...patch, updatedAt: Date.now() } : j)) })),
    setStatus: (id, status) => get().updateJob(id, { status }),
    removeJob: (id) => commit((d) => ({ ...d, jobs: d.jobs.filter((j) => j.id !== id) }))
  }
})
