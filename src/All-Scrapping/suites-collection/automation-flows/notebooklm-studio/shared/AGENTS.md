# notebooklm-studio / shared

**Purpose:** The pure parts of the NotebookLM Studio: the recipe of every output NotebookLM can make with the instructions to paste into its Customise box, the chat prompts for scripts and posts, the steps and brief of a production job, and the types.

**Rules:** no React, no Electron, no network; the same input gives the same text; every file <=120 lines.

**Test:** `npx vitest run tests/unit/notebooklm-recipes.test.ts`
