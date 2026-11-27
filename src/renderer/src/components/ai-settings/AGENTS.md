# AI settings (renderer/components/ai-settings)

**Purpose:** the AI part of Settings (plan v4 §S). It holds the mode switch (Cloud / Hybrid / Local) and the NVIDIA key list, showing each key's state, countdown, requests per minute, use today, and the Test, on/off and Remove controls.

**Interface (`index.ts`):** `AiPoolSection`, `capacityLine`, `untilLabel`.

**Rules:**
- Use only `window.api.collections.aiPool*`.
- A key value is typed once into a password field and is never shown again; the list shows only `…abcd`.
- The main key (`source: 'global'`) is changed in the AI settings, not removed here.
- Adding a second key shows the multi-account warning once.

**Test:** `npx vitest run tests/ui/ai-pool-section.test.tsx`
