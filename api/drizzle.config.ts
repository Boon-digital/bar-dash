import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'postgresql',
  schema: '../shared/src/db/index.ts',
  out: './drizzle',
})
