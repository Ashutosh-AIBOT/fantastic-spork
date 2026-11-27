# Hardware guard (main/hardware-guard)

**Purpose:** plan v4 §W (G-1). Background AI work runs only inside the laptop's limits. That work is embedding, summaries and archive packing.

**Interface (`index.ts`):** `HardwareGuard(dir)` provides `.state()` and `.backgroundOk()`. Also exported: `judge(reading)`, `readHardware(dir)`, `LIMITS`.

**Rules:**
- Background work pauses while any of these holds:
  - free RAM is below 500 MB;
  - CPU load is above 70%;
  - free disk is below 10 GB (it also suggests archiving);
  - the laptop is on battery.
- It resumes by itself, and each change is logged.
- Your own requests are never blocked by it.
- The local model keeps its own memory check (`main/local-ai`).

**Test:** `npx vitest run tests/unit/hardware-guard.test.ts`
