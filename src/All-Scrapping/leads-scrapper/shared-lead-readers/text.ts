/** Plain text of a post: tags and entities removed, e-mail addresses left out (the post is linked, the address is not copied), spaces collapsed. */
export function plain(html: string): string {
  return html.replace(/<p>/gi, ' · ').replace(/<[^>]+>/g, ' ').replace(/&#x2F;/g, '/').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'")
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email on the post]').replace(/\s+/g, ' ').replace(/^[\s·]+/, '').trim()
}
export const iso = (v: unknown): string | null => { const t = typeof v === 'number' ? (v < 1e12 ? v * 1000 : v) : Date.parse(String(v ?? '')); return Number.isFinite(t) && t > 0 ? new Date(t).toISOString() : null }
