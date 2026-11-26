# Tool Evaluation: Socket CLI (`socket`)

- **Repository / Source:** https://github.com/SocketDev/socket-cli (Apache-2.0)
- **Verification of RESEARCH.md `(verify)` item:**
  - Socket CLI provides static supply-chain risk analysis for npm/PyPI packages, **however** `socket scan` / API-backed lookups transmit package manifest/lockfile metadata to `api.socket.dev` and require an API key for full analysis.
  - **Policy in Cosmic-Browser:** Marked `sendsData: true` / opt-in only. Offline local-first scans use `osv-scanner` (local DB / hashless) and `guarddog` heuristics first.
