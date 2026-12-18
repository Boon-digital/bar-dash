// The database tables. They live in shared/ because drizzle-zod turns them into the zod schemas that web/ and api/
// both use. The connection to the database lives only in api/src/db/.
//
// Conventions:
// - Always use `pgTable` from columns.ts: camelCase in code, snake_case in the database
// - `id` is a UUID v7
// - Every main table has createdAt and deletedAt (soft delete: we fill in a date instead of removing the row)
//
// Changed something here? Then `npm run db:generate` writes a new migration in api/drizzle/, and `npm run db:migrate` runs it
export * from './company.ts'
export * from './emails.ts'
export * from './positions.ts'
export * from './schedule.ts'
export * from './shifts.ts'
export * from './users.ts'
