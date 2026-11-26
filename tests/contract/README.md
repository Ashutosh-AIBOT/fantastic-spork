# Card Contract Kit

Shared contract suite (`describeCardContract`) executed automatically against:
- All **12 card levels** (`L1`–`L12`) in `levels.contract.test.tsx`.
- All **non-system project card types** (`CARD_TYPES`) in `card-types.contract.test.tsx`.

## What Each Check Verifies
1. **Render safety & zero `console.error`**: Renders inside `installFakeApi()` without throwing or logging React/runtime errors.
2. **Level tabs**: Verifies the level's tabs (`Overview`/`Dashboard`, `About`, `AI / Xomni`) from `BASE_CARD_LEVELS[level]` are accessible. **Known open item:** L12 project cards render `DashboardPage` without these tabs, so the L12 subject and the 31 card types run this check as `it.fails` (32 expected failures). It turns green when the L12 layout of P12/P13 lands; never delete it.
3. **Level-base inheritance**: Verifies `createFromLevelBase(level, ...)` produces the level's blueprint fields & tabs (on for all 12 levels since C1).
4. **Activity attribution**: Renders inside `startActivityCapture` with `cardContextOf`, clicks the first button, flushes, and asserts a `click` event attributed to `cardId` and `level`.
5. **Own log id**: `cardContextOf(subject.view)` must give exactly this card's id and level, so its events never land in another card's log (e.g. Void 01 and Void 02 are separate).
6. **Open / close**: renders the app's real `useCardActivity` hook with `subject.view`, then navigates away; an `open` and a `close` event for this card must be sent. Every subject must declare `view`.

## Adding a New Subject
Add an entry to `CARD_TYPES` (`src/shared/card-types.ts`) or `BASE_CARD_LEVELS` (`src/shared/card-levels.ts`); both contract test files pick it up automatically.
