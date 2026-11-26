# Feed Evaluation: abuse.ch APIs (ThreatFox, URLhaus, MalwareBazaar, Feodo Tracker)

- **Sources:**
  - ThreatFox API: https://threatfox.abuse.ch/api/
  - URLhaus: https://urlhaus.abuse.ch/api/
  - MalwareBazaar: https://bazaar.abuse.ch/api/
  - Feodo Tracker: https://feodotracker.abuse.ch/blocklist/
- **Verification of RESEARCH.md `(verify)` item:**
  - abuse.ch introduced a free `Auth-Key` header requirement for JSON API queries (`threatfox-api.abuse.ch/api/v1/` and `mb-api.abuse.ch/api/v1/`), while plain-text public blocklists (`feodotracker.abuse.ch/downloads/ipblocklist_recommended.txt`, `urlhaus.abuse.ch/downloads/text_recent/`) remain accessible without an auth key.
  - **Policy in Cosmic-Browser:** `Auth-Key` is optional and stored in OS keychain (`safeStorage`) when provided; requests never include host or user identifiers.
