import { defineConfig } from 'vitest/config'

// Tests format dates in local time; pin the zone so results never depend on the machine.
process.env.TZ = 'UTC'

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/ui/**/*.test.tsx', 'tests/contract/**/*.test.tsx', 'tests/audit/**/*.test.ts', 'tests/architecture/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['tests/setup/person.ts'],
    testTimeout: 15000
  }
})
