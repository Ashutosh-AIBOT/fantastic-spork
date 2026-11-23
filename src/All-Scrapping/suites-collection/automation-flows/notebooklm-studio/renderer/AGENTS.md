# notebooklm-studio / renderer

**Purpose:** The screens of the NotebookLM Studio: the desk with its notebook list, the Sources, Outputs, Chat prompts, Queue and Notebook tabs, and the store that keeps each card's notebooks and jobs on this computer.

**Rules:** only `../shared` and React/zustand; nothing is sent to NotebookLM; the page is opened through the `onOpenUrl` the host gives (inside the card's own tab); every file <=120 lines.

**Test:** `npx vitest run tests/ui/notebooklm-studio.test.tsx`
