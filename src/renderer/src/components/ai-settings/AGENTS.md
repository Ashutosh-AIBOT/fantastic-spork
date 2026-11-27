# AI settings (renderer/components/ai-settings)

**Purpose:** the AI part of Settings (plan v4 §S). It holds the mode switch (Cloud / Hybrid / Local) and the NVIDIA key list, showing each key's state, countdown, requests per minute, use today, and the Test, on/off and Remove controls.

**Interface (`index.ts`):** `AiPoolSection`, `capacityLine`, `untilLabel`, `LocalModelSection` (download on your click, progress, Test, Stop, Remove, allow on battery), `WorkFolderSection` (plan v4 §V), `ArchiveSection` (plan v4 §U: seal / upload / remove from laptop / restore, each a click), `OpenSourceSection` (W-2 GitHub → quarantine → scan → release to a topic; W-3 move the Desktop scan reports, asks first).

**Rules:**
- Use only `window.api.collections.aiPool*`, `localAi*`, `workFolder*`, `archive*` and `openSource*`.
- A key value is typed once into a password field and is never shown again; the list shows only `…abcd`.
- The main key (`source: 'global'`) is changed in the AI settings, not removed here.
- Adding a second key shows the multi-account warning once.

**Test:** `npx vitest run tests/ui/ai-pool-section.test.tsx tests/ui/local-model-section.test.tsx`
