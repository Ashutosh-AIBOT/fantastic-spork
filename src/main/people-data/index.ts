export interface StoredPerson {
  id: string
  name: string
  planetId?: string
  country?: string
  createdAt?: string
  world?: string
}

export const ALL_HARDCODED_PEOPLE: StoredPerson[] = JSON.parse("[{\"id\":\"vp-person-ashutosh\",\"name\":\"Ashutosh\",\"planetId\":\"earth\",\"createdAt\":\"2026-11-21T00:00:00.000Z\",\"world\":\"void-plans\"}]") as StoredPerson[]

export const ACTIVE_PERSON_SETTINGS = {
  activeId: "95630355-6716-4f06-8ce2-18f4941fd68c",
  activeVoid: "vp-person-ashutosh"
}
