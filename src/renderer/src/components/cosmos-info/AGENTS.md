# Cosmos info (renderer/components/cosmos-info)

**Purpose:** The two full-screen Universe pages opened from the Information section of the Galaxy dropdown: Cosmos · About (what the universe is, the Big Bang, expansion, galaxies we know) and Universe Health (vital signs, long forecast, possible endings, a calm closing word).

**Interface:** `CosmosInfoHost` (mount once). State in `lib/cosmos-info.ts`; text in `shared/cosmos-info.json` read through `shared/cosmos-info.ts`.

**Rules:** no text in code (edit the JSON); figures are rounded scientific estimates and say so; while a page is open the top bar's dropdowns are hidden; every file <=120 lines.

**Test:** `npx vitest run tests/ui/cosmos-info.test.tsx tests/unit/cosmos-info.test.ts`
