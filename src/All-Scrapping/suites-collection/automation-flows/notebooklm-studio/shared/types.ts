export type OutputKind = 'audio' | 'video' | 'mindmap' | 'report' | 'flashcards' | 'quiz' | 'infographic' | 'slides'
export type SourceKind = 'url' | 'youtube' | 'text' | 'drive' | 'file'
export type JobStatus = 'planned' | 'prepared' | 'generated' | 'published'
export interface Source { id: string; kind: SourceKind; value: string; note: string; added: boolean }
export interface Notebook { id: string; name: string; topic: string; audience: string; url: string; language: string; sources: Source[]; createdAt: number }
export interface Job { id: string; notebookId: string; output: OutputKind; options: Record<string, string>; instructions: string; status: JobStatus; resultUrl: string; note: string; createdAt: number; updatedAt: number }
export interface StudioData { notebooks: Notebook[]; jobs: Job[] }
export interface OptionDef { key: string; label: string; choices?: readonly string[]; hint?: string }
export interface OutputDef { kind: OutputKind; label: string; icon: string; what: string; options: readonly OptionDef[] }
