# Tool Evaluation: PrivescCheck (Windows)

- **Repository / Source:** https://github.com/itm4n/PrivescCheck (Unlicense / Public Domain)
- **Verification of RESEARCH.md `(verify)` item:**
  - Read-only PowerShell script auditing Windows service permissions, unquoted service paths, AlwaysInstallElevated, scheduled tasks, and registry Run keys.
  - Runs strictly locally (`sendsData: false`), no telemetry.
  - **Policy in Cosmic-Browser:** Vendored/pinned by release tag + SHA-256 in `lock.json` when used on Windows; executed with `powershell -NoProfile -ExecutionPolicy Bypass` on fixed script path only.
