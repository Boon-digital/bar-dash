# BarDash

The dashboard for a bar: reservations, staff planner, stock and tabs. The plan is in `blueprint.md` and `diagrams/`.

## Folders

| Folder      | What                                                                    |
| ----------- | ----------------------------------------------------------------------- |
| `web/`      | The React app (Vite, TanStack Router/Query, shadcn/ui, Tailwind)        |
| `api/`      | The Express server with Drizzle and Postgres                            |
| `shared/`   | Code that both web and api use (database tables, zod schemas)           |
| `tests/`    | End-to-end tests with Playwright (a real browser through the whole app) |
| `docker/`   | Makes the test database the first time Postgres starts                  |
| `diagrams/` | The diagrams of the plan                                                |

The Vitest tests live in a `tests/` folder per package: `web/tests/`, `api/tests/` and `shared/tests/`.

## Web: calling the API

Each feature in `web/src/features/` has one `api.ts` that holds all of its API calls. Components never call `apiFetch` themselves.

- **Reading** goes through a TanStack Query `queryOptions` object, which keeps the key and the fetch together: `useQuery(usersQuery)`.
- **Changing** goes through a `useXxx()` hook with `useMutation`. On success, it uses the query client to refresh or update the queries it affects.

The logged-in user (`currentUserQuery`) lives in `web/src/lib/auth.ts`, because the whole app uses it.

## The first time

You need Node 24 (`nvm use`) and Docker Desktop.

1. Install the packages and start the database:

   ```sh
   npm install
   docker compose up -d
   npx playwright install chromium   # browser for the e2e tests
   ```

2. Copy `api/.env.example` to `api/.env` and fill it in (never commit `api/.env`):

   ```sh
   DATABASE_URL=postgresql://bardash:bardash@localhost:5433/bardash
   APP_URL=http://localhost:5180
   # At least 32 characters. Make your own with: openssl rand -base64 32
   SESSION_SECRET=
   ```

   The API won't start while the Google and Microsoft values are empty. Any text, like `todo`, is enough to log in with a password. Email (`RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REDIRECT_TO`) is optional: without it the app works, but sends no email.

3. Make the tables, and add yourself as the first developer:

   ```sh
   npm run db:migrate
   npm run user:add -- --email you@example.com --name "Your name" --role developer
   npm run user:password-link -- --email you@example.com
   ```

4. Start the app with `npm run dev`, and open the link from step 3 to choose your password. You add other people in the app, via **Admin → Users**.

## Every day

```sh
docker compose up -d   # if the database isn't running yet
npm run dev            # API on http://localhost:3100, web on http://localhost:5180
```

Open http://localhost:5180. Vite forwards everything under `/api` to the API. The ports are different from Miceflow's, so both apps can run at the same time.

## Scripts

| Command                      | What it does                                                           |
| ---------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`                | Start API and web together, with automatic reloading                   |
| `npm test`                   | All Vitest tests (shared, api, web)                                    |
| `npm run test:e2e`           | The Playwright tests (starts `npm run dev` itself if it isn't running) |
| `npm run typecheck`          | Check TypeScript                                                       |
| `npm run lint`               | Check ESLint and Prettier                                              |
| `npm run format`             | Format all code neatly (Prettier + ESLint)                             |
| `npm run build`              | Build everything for production                                        |
| `npm start`                  | Start the built app (Express serves both API and web on port 3100)     |
| `npm run db:generate`        | Make a new migration after a change in `shared/src/db/`                |
| `npm run db:migrate`         | Run new migrations on your local database                              |
| `npm run db:reset`           | Empty the local database and run all migrations again                  |
| `npm run db:seed`            | Add test people (The Simpsons) with shifts to your local database      |
| `npm run user:add`           | Add a user from the command line                                       |
| `npm run user:role`          | Change someone's role, e.g. to make the first developer                |
| `npm run user:password-link` | Make a one-time link to choose a password (valid for 3 days)           |
| `npm run theme:add`          | Add a theme from a tweakcn link (don't use `npx shadcn add`)           |

## Database

Postgres runs in Docker on `localhost:5433`. User, password and database are all `bardash`.

The Vitest tests use a separate database, `bardash_test`, so they never touch your data. The Playwright tests use your local database and add a test admin there (`e2e-admin@bardash.test`).
