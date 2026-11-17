# Hubs persistence (main/hubs)

**Purpose:** Stores hub data (`hubs.json`) for the rules in `src/hubs`.

**Interface:** `fileHubPersist(userData)` gives a `HubPersist` for `new HubStore(persist, newId)`.

**Rules:** only this folder touches the disk for hubs; writes are atomic; a bad file starts empty and is logged.

**Test:** `npx vitest run tests/unit/hubs`.
