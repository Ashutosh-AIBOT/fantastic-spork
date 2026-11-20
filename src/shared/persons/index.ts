import { homeTemplate, type PersonHome } from '../person-home'
import { ASHUTOSH_HOME, ASHUTOSH_ID } from './ashutosh'

export { ASHUTOSH_ID } from './ashutosh'
const BY_ID: Record<string, PersonHome> = { [ASHUTOSH_ID]: ASHUTOSH_HOME }
/** The written Home page of a person of Voids Plans; a person nobody has written yet gets the empty page. */
export const homeOf = (id: string, name: string): PersonHome => BY_ID[id] ?? homeTemplate(id, name)
