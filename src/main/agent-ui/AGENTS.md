# Agent UIs (main/agent-ui)

**Purpose:** tells whether the local web pages of Hermes (9119), Paperclip (3100) and OpenClaw (18789) answer. It also starts them on the person's click, so their tabs are never just blank.

**Interface (`index.ts`):** `registerAgentUiIpc()` wires `agent-ui:status` and `agent-ui:start`. Also exported: `agentUiStatus`, `startAgentUi`, `findBin`, `AGENT_URL`, `PAPERCLIP_VERSION`.

**Rules:**
- **Local only:** pages are on 127.0.0.1.
- **Starting is the person's click:**
  - Hermes: `hermes dashboard --host 127.0.0.1 --port 9119 --no-open`
  - OpenClaw: `systemctl --user start openclaw-gateway.service`
  - Paperclip: `paperclipai run`
- **Never installs anything:** Paperclip is installed by the person (`npm install -g paperclipai@<pinned version>`); the page shows the command.
- **Binaries:** found on PATH, in `~/.local/bin` or in an nvm Node's bin.

**Test:** `npx vitest run tests/unit/agent-ui.test.ts tests/ui/agent-down-gate.test.tsx`
