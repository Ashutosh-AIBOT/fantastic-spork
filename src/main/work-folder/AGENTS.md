# Work folder (main/work-folder)

**Purpose:** plan v4 §V. This is the tagged Desktop work folder (default `~/Desktop/Cosmic-Work`) for what Cosmic collects and makes:

| Folder | What goes there |
|---|---|
| `00-inbox` | things to sort |
| `10-opensource/_quarantine` | every fresh GitHub clone, never run |
| `10-opensource/<topic>` | cleared repos, by topic |
| `20-collected` | readable data exports |
| `30-summaries` | summaries as Markdown |
| `40-models` | local model files |
| `50-archive-staging` | sealed archive packs before upload |
| `60-reports` | scan and eval reports |
| `90-scratch` | throwaway work |

**Interface (`index.ts`):**
- `workRoot(userData)`, `workPath(userData, dir, …)`, `ensureWorkFolders(root)`, `writeTag(item, tag)`, `tagFileOf(item)`, `WORK_DIRS`.
- `registerWorkFolderIpc(userData)` wires `work-folder:get|set|create|tidy-list|tidy-move` and `opensource:list|fetch|release`.
- `Quarantine` (W-2), `desktopReports` / `moveReports` (W-3), `exportSummary` / `exportCollected`.

**Rules:**
- Live databases stay in the app data folder; this folder holds exports only.
- Never keys or tokens.
- Folders are created only when you click, or when a feature first needs its own folder (e.g. the local model download).
- Existing Desktop folders are never moved or deleted.
- An existing README is never overwritten.
- Every item placed here gets a `.cosmic-tag.json` (`what`, `from`, `when`, `why`, `card`, `scan`, `licence`).

- **Open source:** a clone (github.com only) goes to `_quarantine` with hooks, submodules, symlinks and LFS filters off. Nothing in it is run or installed. The security scanner checks it, and only a clean repo can be released to a topic.
- **Desktop reports:** only the Desktop's `scan-report-*.txt` files are ever moved, and only after the person says yes.

**Test:** `npx vitest run tests/unit/work-folder.test.ts tests/unit/quarantine.test.ts tests/unit/work-folder-tidy.test.ts`
