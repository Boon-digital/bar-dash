// Tests always use a separate database, so they can never touch your own local data
export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? 'postgresql://bardash:bardash@localhost:5433/bardash_test'
