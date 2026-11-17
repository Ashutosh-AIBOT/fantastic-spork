# 06-workspace-shell (styles)

**Purpose:** Parts of the former `06-workspace-shell.css`, kept in the same order so the cascade is unchanged.

**Interface:** `../06-workspace-shell.css` imports the parts in order; `assets/main.css` imports that file.

**Rules:** never reorder parts; add new rules at the end of the part for their screen; parts stay under 300 lines.

**Test:** `npx vitest run tests/architecture`.
