# Laptop (main/laptop)

**Purpose:** Reads this laptop live (CPU, memory, disks, temperatures, battery, GPU, programs, services, containers, ports, which Linux tools exist) and finds the AI agents installed on it (Hermes, OpenClaw, Claude Code, ...).

**Interface:** `registerLaptopIpc()` gives `laptop:health`, `laptop:agents`, `laptop:agent-set`; `laptopAnswer(question)` is the tool Planet Xomni uses to answer laptop questions without a model.

**Rules:** programs are run with `execFile`, never a shell, with a timeout; a missing tool is left out, never an error; only agents in `KNOWN` with a fixed `start` command can be started; nothing is written; nothing leaves the laptop.

**Test:** `npx vitest run tests/unit/laptop.test.ts`
