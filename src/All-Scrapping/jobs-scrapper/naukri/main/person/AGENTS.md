# naukri / main / person

**Purpose:** Who the person is, for the Naukri agent and for applications: `extract.ts` builds the profile (name, headline, contact, summary, skills, education, resumes by role) from the text of the resumes; `store.ts` keeps it, and the answers the person saved for portal questions, in one local file.

**Rules:**
- Pure: the resume text and file access are injected; nothing is guessed, what a resume does not say stays empty.
- Stays on this computer; the text goes only to the person's own AI key, and only to answer the person.
- Saved answers survive a refresh; files <=120 lines.

**Test:** `npx vitest run tests/unit/naukri-person.test.ts`
