import { describe, expect, it } from 'vitest'

// Every URL for the model, fonts and data must come from assetUrl() / BASE_URL.
// This test fails if a source file contains a string like '/model/...' with a leading slash.
const files = import.meta.glob('/src/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

const HARD_CODED = /['"`]\/(model|fonts|data)\//

describe('no hard-coded leading-slash asset paths', () => {
  it('scans source files', () => {
    expect(Object.keys(files).length).toBeGreaterThan(0)
  })

  it('finds no "/model/", "/fonts/" or "/data/" string literals in src/', () => {
    const offenders = Object.entries(files)
      .filter(([path]) => !path.endsWith('noHardcodedPaths.test.ts'))
      .filter(([, source]) => HARD_CODED.test(source))
      .map(([path]) => path)
    expect(offenders).toEqual([])
  })
})
