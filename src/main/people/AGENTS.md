# People (main)

**Purpose:** The accounts (people) of this computer. A person has a name they typed and the planet they live on. Saved in `userData/people.json`.

**Interface:** `registerPeopleIpc(userData)`, `PeopleStore`. Import from `main/people`.

**Rules:** an account is created only where `lifeOf(planet).possible` is true (checked here, not only in the screen); names are trimmed, 1–60 characters, unique per planet; nothing is filled in for the person; results are `{ ok, value | error }` and handlers never throw.

**Test:** `npx vitest run tests/unit/people`
