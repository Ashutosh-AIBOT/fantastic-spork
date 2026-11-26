# Card activity (main/card-activity)

**Purpose:** The complete activity log of every card, L1–L12: clicks, double-clicks, right-clicks, shortcut keys, field edits (which field, never the value), cursor stops (≥ 0.8 s), opening/leaving a card, every app log line that names the card, and every agent call on it.

**Interface (`index.ts`):** `registerCardActivity(userData)` wires IPC `activity:append|read|cards`, copies `log.project` lines in, and purges; `cardActivity()` returns the store. Capture lives in the renderer: `renderer/src/lib/activity/` (`startActivityCapture`, `cardContextOf`, `useCardActivity`).

**Rules:** one append-only file per card per day: `<userData>/card-activity/<card>/<YYYY-MM-DD>.jsonl`; card ids become safe folder names (never `.`/`..`); every event is cleaned to known fields and masked with `shared/secrets`; 20 MB per card per day, then one marker line; 30 days kept. Typed text and field values are never recorded. Logging never throws into the app.

**Test:** `npx vitest run tests/unit/card-activity tests/ui/card-activity-capture.test.tsx`
