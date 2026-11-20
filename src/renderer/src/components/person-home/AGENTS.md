# Person Home (renderer/components/person-home)

**Purpose:** The Home screen of a person of Voids Plans: a sidebar (Dashboard first, then About me, Home, School, College, every way to earn - Company worker, Content creation with up to 7 profiles, Social media, Trader, Freelancer, Business, More ways - then Money and risks, and the journey: Targets and wishes with the five stages to Top 1, Tries and failures, Daily check-in) and the chosen page. The same for everyone; only what is written differs.

**Interface:** `PersonHomePage({ id, name })`. The pages are data (`shared/person-pages.ts`); a person's hand-written starting answers are in `shared/persons/`; what a person writes is saved in main (`main/people/person-data-store.ts`, `userData/person-data.json`) over `window.api.people.data / setValue / addEntry / updateEntry / removeEntry`. `window.api.people.context(id)` gives a plain-text brief of the person for an AI agent (`shared/person-context.ts`).

**Rules:** nothing is invented: an unanswered field says "Not provided yet" and a click writes it; the persons are independent of each other; the goal is the same for all; history (targets, wishes, tries, check-ins) is only added to or removed by the person.

**Test:** `npx vitest run tests/ui/person-home.test.tsx tests/unit/persons tests/unit/people`
