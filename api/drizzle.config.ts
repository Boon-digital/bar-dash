import { defineConfig } from 'drizzle-kit'

// For `npm run db:generate`: compares the tables in shared/src/db/ with the migrations in drizzle/
// and writes a new migration with the difference. It does not need a database for that
export default defineConfig({
  dialect: 'postgresql',
  schema: '../shared/src/db/index.ts',
  out: './drizzle',
})
