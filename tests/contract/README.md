# Card Contract Kit

Shared contract suite (`describeCardContract`) executed automatically against:
- All **12 card levels** (`L1`–`L12`) in `levels.contract.test.tsx`.
- All **non-system project card types** (`CARD_TYPES`) in `card-types.contract.test.tsx`.

## What Each Check Verifies
1. **Render safety & zero `console.error`**: Renders inside `installFakeApi()` without throwing or logging React/runtime errors.
2. **Level tabs**: Verifies the level's tabs (`Overview`/`Dashboard`, `About`, `AI / Xomni`) from `BASE_CARD_LEVELS[level]` are accessible.
3. **Level-base inheritance**: Verifies `createFromLevelBase(level, ...)` produces the level's blueprint fields & tabs (`it.todo` for `L7`–`L12` until C1 migrates their creators).
4. **Activity attribution**: Renders inside `startActivityCapture` with `cardContextOf`, clicks the first button, flushes, and asserts a `click` event attributed to `cardId` and `level`.
5. **Exit close event**: Verifies leaving via Exit records a `close` event for the card.

## Adding a New Subject
Add an entry to `CARD_TYPES` (`src/shared/card-types.ts`) or `BASE_CARD_LEVELS` (`src/shared/card-levels.ts`); both contract test files pick it up automatically.
