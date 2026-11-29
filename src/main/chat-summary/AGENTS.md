# chat-summary — smart cleaning of old chats and research (B-06)

**What:** once a day (after 23:50, checked every 30 min) chats (copies in `~/.cosmic/chats`) and research jobs older than 14 days get ONE agent call each (≤ 6 a day, the rest wait). The summary and each important fact go to the Knowledge Desk (kind `important`, source `chat-summary`) with the address `cosmic://chat/<card>/<conv>/<msg>` or `cosmic://research/<id>`; from the Desk they reach the sealed private-logs file of that day.

**Never:** delete, edit or move a chat or a research job (the owner's rule: history is kept). There is no delete call in this folder; a test checks the source for it.
A bad agent reply keeps the item for the next run. State (`~/.cosmic/chat-summary/state.json`) remembers what was done (`chat:<card>:<conv>:<updatedAt>`), so a run twice does nothing twice; a chat that changed later is summarised again.

**Test:** `npx vitest run tests/unit/chat-summary.test.ts`
