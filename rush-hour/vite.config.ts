import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  base: './', // relative paths, so the build runs from any folder or static host
  plugins: [react()],
  build: { target: 'es2022', chunkSizeWarningLimit: 1300 },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 60_000 },
})
