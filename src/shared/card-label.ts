import { isProfileHomeId, slugOfCard } from './profile-home'

/** The name to show for a card. Cards of the built-in domains are stored as "<Domain> · <Section>"; inside their own domain the domain name is noise, so only the section is shown.
 * A World Leaders card (its id starts with `sys-` and a four-digit person number) keeps the person's name, because cards of many people are listed together.
 * A Profile Home card includes the person's name (e.g. "Profile Home (Ashutosh)"). */
export function cardLabel(p: { id?: string; name?: string; teamName?: string; system?: boolean }): string {
  if (isProfileHomeId(p.id)) {
    const slug = slugOfCard(p.id)
    if (slug) {
      const name = slug.charAt(0).toUpperCase() + slug.slice(1)
      return `Profile Home (${name})`
    }
    return 'Profile Home'
  }
  const full = p.name || p.teamName || ''
  if (!p.system || /^sys-\d{4,}-/.test(p.id ?? '')) return full
  const i = full.indexOf(' · ')
  return i > 0 && i + 3 < full.length ? full.slice(i + 3) : full
}
