# Void (renderer/components/void)

**Purpose:** The Void, the first dropdown of the top bar. Its top entry (The Void, Absolute) opens one plain page: the picture of the Void as the artwork alone, filling the whole screen (the round logo is only in the dropdown). Below it the Voids: Void 01 is our universe (the Galaxy dropdown and the rest follow it, the default), Void 02 and Void 03 are coming soon.

**Interface:** `VoidButton` (top bar), `VoidPage` (mounted by `CosmosInfoHost`), `VoidMark` (the round picture for any place that needs the logo). State in `lib/void-ui.ts`; the picture is `void-image.ts` (embedded).

**Rules:** while the page is open the top bar shows only the Void dropdown (`is-info-0`); the circle never moves or reacts; Esc or choosing Void 01 returns to the app.

**Test:** `npx vitest run tests/ui/void.test.tsx`
