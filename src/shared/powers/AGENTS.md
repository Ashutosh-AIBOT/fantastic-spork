# Powers (shared)

**Purpose:** A power is a suite (Slack, WhatsApp, Teams, AgentWork...) switched on for one project card. With the power off, Xomni refuses with a clear message and runs nothing for that site.

**Interface:** `isPowerOn`, `anyPowerOn`, `powerState`, `setPower`, `setPowerStatus`, `powerRefusal`, `NO_POWERS_MESSAGE`, types. Import from `shared/powers`.

**Rules:** a card is gated once it has a `powers` record (empty is fine); cards without one keep working unchanged; functions never change their input; refusal text names the suite and says where to add it; no Electron, no DOM.

**Test:** `npx vitest run tests/unit/powers`.
