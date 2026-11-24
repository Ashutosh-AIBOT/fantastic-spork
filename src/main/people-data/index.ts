export interface StoredPerson {
  id: string
  name: string
  planetId?: string
  country?: string
  createdAt?: string
  world?: string
}

export const ALL_HARDCODED_PEOPLE: StoredPerson[] = JSON.parse("[{\"id\":\"vp-person-ashutosh\",\"name\":\"Ashutosh\",\"planetId\":\"earth\",\"createdAt\":\"2026-11-21T00:00:00.000Z\",\"world\":\"void-plans\"},{\"id\":\"vp-person-thiago\",\"name\":\"Thiago Barbosa Lima\",\"planetId\":\"earth\",\"country\":\"BR\",\"createdAt\":\"2026-11-21T00:00:00.000Z\",\"world\":\"void-plans\"},{\"id\":\"vp-person-amara\",\"name\":\"Amara Okafor\",\"planetId\":\"earth\",\"country\":\"NG\",\"createdAt\":\"2026-11-21T00:00:00.000Z\",\"world\":\"void-plans\"},{\"id\":\"vp-person-mateo\",\"name\":\"Mateo Fernández\",\"planetId\":\"earth\",\"country\":\"MX\",\"createdAt\":\"2026-11-21T00:00:00.000Z\",\"world\":\"void-plans\"},{\"id\":\"vp-person-liam\",\"name\":\"Liam O’Connor\",\"planetId\":\"earth\",\"country\":\"US\",\"createdAt\":\"2026-11-21T00:00:00.000Z\",\"world\":\"void-plans\"},{\"id\":\"vp-person-wei\",\"name\":\"Wei Chen\",\"planetId\":\"earth\",\"country\":\"CN\",\"createdAt\":\"2026-11-21T00:00:00.000Z\",\"world\":\"void-plans\"},{\"id\":\"vp-person-kwame\",\"name\":\"Kwame Mensah\",\"planetId\":\"earth\",\"country\":\"GH\",\"createdAt\":\"2026-11-21T00:00:00.000Z\",\"world\":\"void-plans\"},{\"id\":\"95630355-6716-4f06-8ce2-18f4941fd68c\",\"name\":\"Ashutosh\",\"planetId\":\"earth\",\"createdAt\":\"2026-11-23T13:14:59.857Z\"}]") as StoredPerson[]

export const ACTIVE_PERSON_SETTINGS = {
  activeId: "95630355-6716-4f06-8ce2-18f4941fd68c",
  activeVoid: "vp-person-ashutosh"
}
