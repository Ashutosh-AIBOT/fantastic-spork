/** The 6 ready-made colour packages for the floating mascot avatar (picked in Settings → Mascot). */
export type MascotPack = 'purple' | 'blue' | 'teal' | 'pink' | 'orange' | 'green'
export const MASCOT_PACKS: ReadonlyArray<{ id: MascotPack; label: string }> = [
  { id: 'purple', label: 'Nebula Purple' },
  { id: 'blue', label: 'Deep Blue' },
  { id: 'teal', label: 'Comet Teal' },
  { id: 'pink', label: 'Nova Pink' },
  { id: 'orange', label: 'Solar Orange' },
  { id: 'green', label: 'Aurora Green' }
]
export const isMascotPack = (v: unknown): v is MascotPack => MASCOT_PACKS.some((p) => p.id === v)

/** The expressions the mascot can show, driven by what it is doing right now. */
export type MascotExpression = 'idle' | 'happy' | 'thinking' | 'excited' | 'sad' | 'surprised' | 'sleepy' | 'error' | 'searching' | 'offline'
