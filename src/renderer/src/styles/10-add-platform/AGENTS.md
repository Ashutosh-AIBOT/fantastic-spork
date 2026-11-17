# 10-add-platform (styles)

**Purpose:** Parts of the former `10-add-platform.css`, kept in the same order so the cascade is unchanged.

**Interface:** `../10-add-platform.css` imports the parts in order; `assets/main.css` imports that file.

**Rules:** never reorder parts; add new rules at the end of the part for their screen; parts stay under 300 lines.

**Test:** `npx vitest run tests/architecture`.
