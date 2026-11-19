export function renderSite(site: { id: string; name: string; host: string }, o: { mode: string; url: string; fixtureName: string }): Record<string, string>
export function renderTest(site: { id: string }, fixtureName: string, url: string): string
export function markCustom(registryText: string, id: string): string
