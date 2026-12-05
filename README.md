# BarDash

The dashboard for a bar: reservations, staff planner, stock and tabs. The plan is in `blueprint.md` and `diagrams/`.

It uses the same stack and base as Miceflow 3.0. So far you can log in, admins can manage users (Admin → Users), when everyone can work (Staff → Availability), and the details, positions and opening hours of the bar (Admin → Company). In the roster (Staff → Roster) admins plan who works when, per week or per day. The staff see what is published.

## Folders

| Folder    | What                                                                    |
| --------- | ----------------------------------------------------------------------- |
| `web/`    | The React app (Vite, TanStack Router/Query, shadcn/ui, Tailwind)        |
| `api/`    | The Express server with Drizzle and Postgres                            |
| `shared/` | Code that both web and api use (database tables, zod schemas)           |
| `tests/`  | End-to-end tests with Playwright (a real browser through the whole app) |

The Vitest tests live in a `tests/` folder per package: `web/tests/`, `api/tests/` and `shared/tests/`.

## The first time

You need: Node 24 (`nvm use`) and Docker Desktop.

1. Install the packages and start the database:

   ```sh
   npm install
   docker compose up -d
   npx playwright install chromium   # browser for the e2e tests
   ```

2. Make the file `api/.env` with your local settings (never commit this file):

   ```sh
   DATABASE_URL=postgresql://bardash:bardash@localhost:5433/bardash
   APP_URL=http://localhost:5180
   # Make your own with: openssl rand -base64 32
   SESSION_SECRET=

   # "todo" is enough to start the app and log in with a password. See "Google and Microsoft" below
   GOOGLE_CLIENT_ID=todo
   GOOGLE_CLIENT_SECRET=todo
   MICROSOFT_CLIENT_ID=todo
   MICROSOFT_CLIENT_SECRET=todo
   ```

3. Make the tables, and add yourself as the first developer:

   ```sh
   npm run db:migrate
   npm run user:add -- --email you@example.com --name "Your name" --role developer
   npm run user:password-link -- --email you@example.com
   ```

4. Start the app with `npm run dev`, and open the link from step 3 to choose your password. You are logged in right away.

After that you add others in the app itself, via **Admin → Users**. As long as Google and Microsoft are not set up, they need a password: click their name, choose **Create link** and send them that link yourself.

### Google and Microsoft

Only people in the `users` table can get in, also with Google or Microsoft: we recognise someone by their email address. To make those two buttons work, you need an OAuth app at each of them. Put its id and secret in `api/.env`, and add these callback addresses to it:

- Google Cloud Console → Credentials → the OAuth client → _Authorized redirect URIs_: `http://localhost:5180/api/auth/google/callback`
- Azure Portal → App registrations → the app → Authentication → _Redirect URIs_: `http://localhost:5180/api/auth/microsoft/callback`

## Every day

```sh
docker compose up -d   # if the database isn't running yet
npm run dev            # API on http://localhost:3100, web on http://localhost:5180
```

Open http://localhost:5180. Vite forwards everything under `/api` to the API. So the browser sees one address and you don't need CORS.

The ports are different from Miceflow's (3000, 5173 and 5432), so both apps can run at the same time.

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
| `npm run db:generate`        | Make a new migration after a change in `shared/src/db/` (see Database) |
| `npm run db:migrate`         | Run new migrations on your local database                              |
| `npm run db:reset`           | Empty the local database and run all migrations again                  |
| `npm run db:seed`            | Add test people with shifts to your local database (see Database)      |
| `npm run user:add`           | Add a user from the command line                                       |
| `npm run user:password-link` | Make a one-time link to choose a password (valid for 3 days)           |

## Database

Postgres runs in Docker. Connect with TablePlus (or another tool):

| Field    | Value       |
| -------- | ----------- |
| Host     | `localhost` |
| Port     | `5433`      |
| User     | `bardash`   |
| Password | `bardash`   |
| Database | `bardash`   |

The Vitest tests use a separate database, `bardash_test`. That way they never touch your local data. The Playwright tests use the app itself, so they add a test admin (`e2e-admin@bardash.test`) to your local database.

### Test people

`npm run db:seed` adds the people of Moe's bar from The Simpsons to your local database, with shifts for last week, this week and next week. Your own users and their shifts stay the same. Run it again whenever you like: only the test people start over, with shifts around that day. They are in `api/scripts/db-seed.ts`.

### Add a table or column

1. Change or add a table in `shared/src/db/`. Always use `pgTable` from `columns.ts`: in code a column is called `createdAt`, in the database `created_at`
2. `npm run db:generate`: Drizzle compares the tables with the migrations and writes a new migration in `api/drizzle/`. Read through the SQL
3. `npm run db:migrate`: runs the new migration on your local database (the tests do that themselves)

## Roles and rights

What each role may do is in one list: `shared/src/permissions.ts`. The code always asks for a right (`roster.view`), never for a role (`admin`).

| Right           | What                            | developer | admin | user |
| --------------- | ------------------------------- | --------- | ----- | ---- |
| `roster.view`   | See the roster                  | yes       | yes   | yes  |
| `roster.manage` | Change the roster               | yes       | yes   | no   |
| `availability`  | See and change the availability | yes       | yes   | no   |
| `users`         | Add, change and remove people   | yes       | yes   | no   |
| `company`       | Change the Company page         | yes       | yes   | no   |
| `impersonate`   | Log in as someone else          | yes       | no    | no   |
| `developers`    | See and add developers          | yes       | no    | no   |

Making something new that not everyone may use? Check the right in two places:

- **API** (the real protection): `router.use(requirePermission('roster.manage'))`, from `api/src/lib/auth.ts`
- **Web** (only hides what you can't use): `requirePermission(context.user, 'roster.view')` in the `beforeLoad` of a page, or `can(user.role, 'roster.manage')` around a button

### Developers

A developer may do everything, also every right you add later. Other people do not see developers in **Admin → Users**, and cannot change, remove or add one. The API takes care of that (`visibleRoles` in `shared/src/permissions.ts`), so it is not only hidden on the screen.

Only a developer can make someone else a developer. For the first one, or if there is none left, use the command line. This is for someone who is already in the app:

```sh
npm run user:role -- --email you@example.com --role developer
```

### Log in as someone else

Only for developers. To test the app as another role, or to see a problem the way someone else sees it: **Admin → Users**, and click the eye at the end of their row. You then have their rights and their data, and what you change is real. The bar at the top shows who you are; **Stop** makes you yourself again. It works for everyone who does not have the right `impersonate` themselves, so not for other developers.

The API then knows two people (set in `api/src/lib/auth.ts`). Normally they are the same:

| In the code    | Who                             | Use it for                              |
| -------------- | ------------------------------- | --------------------------------------- |
| `req.user`     | The person you are logged in as | Almost everything: rights, "my" data    |
| `req.realUser` | Who is really behind the screen | Who did it: `created_by`, `changed_by`… |

So for a new table with a `created_by`, always save `req.realUser!.id`, and write a test for it. Otherwise it looks like someone did a thing they never did.

## Languages

The app is in English and Dutch. You choose yours via your name at the bottom left → **Settings** → **Language**. It is saved with your user, so it is the same on every device. Until you choose, the app follows your browser.

All texts are in `web/src/locales/`: one file per language, with the same names in each. So never write text in a component, but:

1. Add it to `en.json` **and** `nl.json`, e.g. `"planned": "Planned"` under `roster`. Forget one, and `npm run typecheck` fails
2. Use it: `const { t } = useTranslation()`, and then `t('roster.planned')`

| What                  | How                                                                                                               |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| A name in the text    | `"done": "{{name}} can now log in"` and `t('users.invite.done', { name: user.name })`                             |
| A date                | `formatDate(…)` from `web/src/lib/format.ts`                                                                      |
| An error from the API | `errorMessage(error)`, not `error.message`. Needs its own text? Give it its own code in `shared/src/api-error.ts` |
| An error in a form    | Happens by itself: `.min(12)` in a schema becomes "Use at least 12 characters" (`web/src/lib/i18n.ts`)            |

A new language: add it to `languageEnum` in `shared/src/db/users.ts`, make a migration, and add its file. TypeScript then shows the other places that need it.

## Themes

You choose a theme via your name at the bottom left → **Settings** → **Appearance**, just like light, dark or system. The choice is saved in your browser.

To add or update a theme from [tweakcn](https://tweakcn.com), copy the link to its JSON and run `npm run theme:add -- <link>`. Do **not** use `npx shadcn add <link>`: that overwrites the colours in `index.css`, and then you only have one theme.
