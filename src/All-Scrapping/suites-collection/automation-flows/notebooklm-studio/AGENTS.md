# notebooklm-studio (suite)

**Purpose:** A production desk for Google NotebookLM on a content-creation card: notebooks (topic, link), source packs (links, text, videos, files), one recipe for each thing NotebookLM can make (Audio Overview, Video Overview, Mind Map, Report, Flashcards, Quiz, Infographic, Slides) with the instructions to paste into its Customise box, a library of chat prompts for scripts, hooks and posts, and a production queue (planned, prepared, generated, published) with result links and notes. It works in the card's own signed-in Google session: it prepares and opens, you press Generate.

**Public API:** `renderer/index.ts` (`NotebookLmStudio`, `useStudio`), `shared/` (pure recipes, prompts and plans).

**Rules:** nothing is clicked or typed into NotebookLM by the app (it has no public API and its page changes); the app only prepares text, copies it and opens the notebook inside the card's tab; data stays on this computer (per card); import only this folder and `src/shared`; every file <=120 lines.

**Test:** `npx vitest run tests/unit/notebooklm-recipes.test.ts tests/ui/notebooklm-studio.test.tsx`
