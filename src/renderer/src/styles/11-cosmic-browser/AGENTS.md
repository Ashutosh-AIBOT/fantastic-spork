# 11-cosmic-browser (styles)

**Purpose:** Parts of the former `11-cosmic-browser.css`, kept in the same order so the cascade is unchanged.

**Interface:** `../11-cosmic-browser.css` imports the parts in order; `assets/main.css` imports that file.

**Rules:** never reorder parts; add new rules at the end of the part for their screen; parts stay under 300 lines.

**Test:** `npx vitest run tests/architecture`.
