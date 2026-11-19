/** Cut a page into the repeated blocks (job cards) that each start with `marker`. Nothing before the first marker is returned. */
export function splitBlocks(html: string, marker: RegExp): string[] {
  const g = new RegExp(marker.source, marker.flags.includes('g') ? marker.flags : `${marker.flags}g`)
  const starts = [...html.matchAll(g)].map((m) => m.index ?? 0)
  return starts.map((s, i) => html.slice(s, starts[i + 1] ?? html.length))
}

/** The first capture of `re` in `text`, tidied (tags removed, entities decoded, whitespace collapsed), or ''. */
export function pick(text: string, re: RegExp): string {
  const m = re.exec(text)
  return m?.[1] ? m[1].replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#039;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim() : ''
}

/** Every capture of `re` (with the g flag added), tidied, with empty ones dropped. */
export function pickAll(text: string, re: RegExp): string[] {
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`)
  return [...text.matchAll(g)].map((m) => (m[1] ?? '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()).filter(Boolean)
}
