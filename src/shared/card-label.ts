/** The name to show for a card. Cards of the built-in domains are stored as "<Domain> · <Section>"; inside their own domain the domain name is noise, so only the section is shown. */
export function cardLabel(p: { name?: string; teamName?: string; system?: boolean }): string {
  const full = p.name || p.teamName || ''
  if (!p.system) return full
  const i = full.indexOf(' · ')
  return i > 0 && i + 3 < full.length ? full.slice(i + 3) : full
}
