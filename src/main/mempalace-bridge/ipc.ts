import { createMemPalaceClient, type MemPalaceBridge } from './client'

let instance: MemPalaceBridge | null = null

export function setAppMemPalace(client: MemPalaceBridge | null): void {
  instance = client
}

export function appMemPalace(): MemPalaceBridge | null {
  return instance
}

export function initMemPalaceBridge(userData: string): MemPalaceBridge {
  const client = createMemPalaceClient({ userData })
  instance = client
  return client
}
