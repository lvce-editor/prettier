import { join } from 'node:path'
import { root } from './root.ts'

// Baseline: 502,800 bytes on Linux; the threshold leaves headroom for CI platform variance.
// Babel and Prettier load on demand in separate workers, so prettierMain.js must stay small.
export const threshold = 700_000

export const workerPath = join(root, 'dist', 'dist', 'prettierMain.js')

export const playwrightPath = new URL(
  '../../../node_modules/playwright/index.mjs',
  import.meta.url,
).toString()
