import type { Profile } from "../../shared/types"
import { readSeed } from "../storage/seed-data"

export const TOTAL_HARDCODED_PROFILES = 1523

/** Reads the built-in profiles from resources/seed/profiles.json. Call it only when they are needed: it is not cached. */
export function loadHardcodedProfiles(): Profile[] {
  return readSeed<Profile>("profiles")
}

export function getBackupProfileById(id: string): Profile | undefined {
  return loadHardcodedProfiles().find((p) => p.id === id)
}
