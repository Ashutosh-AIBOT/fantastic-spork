import { vi } from 'vitest'

/** Shared recording state for the login-shell characterization tests (no imports of app code). */
export const calls: string[] = []
export const handlers = new Map<string, (payload: unknown) => Promise<unknown>>()
export const chrome = { slack: vi.fn(), google: vi.fn() }
