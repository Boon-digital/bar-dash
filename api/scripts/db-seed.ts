// Fills your local database with people from The Simpsons and their shifts, so there is something to see in the roster.
//   npm run db:seed
// It never touches your own users and their shifts. Run it again whenever you like, e.g. next week:
// then only the Simpsons start over, with shifts around that day.
// This is not a migration, because those also run on production
import { and, asc, eq, inArray } from 'drizzle-orm'
import {
  allDay,
  positions,
  scheduleExceptions,
  shifts,
  todayIn,
  users,
  type HoursDay,
  type InviteUser,
} from '@bardash/shared'
import { db, pool } from '../src/db/index.ts'
import { notDeleted } from '../src/lib/soft-delete.ts'
import { getCompany } from '../src/modules/company/company.service.ts'
import { addException, getWeek, saveWeek } from '../src/modules/hours/hours.service.ts'
import { toMoments } from '../src/modules/shifts/shifts.service.ts'
import { inviteUser } from '../src/modules/users/users.service.ts'
import { onlyLocal } from './only-local.ts'

const [mon, tue, wed, thu, fri, sat, sun] = [0, 1, 2, 3, 4, 5, 6] as const
const everyDay = [mon, tue, wed, thu, fri, sat, sun]

type SeedShift = [day: number, startTime: string, endTime: string, notes?: string]

interface SeedPerson {
  name: string
  role?: InviteUser['role']
  // When they can work. Without it: all day, every day
  week?: HoursDay[]
  thisWeek: SeedShift[]
  // Last week and next week
  otherWeeks: SeedShift[]
}

const hours = (days: number[], times: { startTime: string; endTime: string }): HoursDay[] =>
  days.map((dayOfWeek) => ({ dayOfWeek, ...times }))

const people: SeedPerson[] = [
  {
    // The manager. He also is the one who made all the shifts below
    name: 'Moe Szyslak',
    role: 'admin',
    thisWeek: [
      [tue, '16:00', '01:30', 'Opens and closes'],
      [thu, '16:00', '01:30'],
      [sat, '16:00', '02:30'],
    ],
    otherWeeks: [
      [wed, '16:00', '01:30'],
      [fri, '16:00', '01:30', 'Opens and closes'],
      [sat, '20:00', '02:30'],
    ],
  },
  {
    // Has a holiday next week, but also a shift then: a warning
    name: 'Homer Simpson',
    thisWeek: [
      [wed, '17:00', '23:00'],
      [fri, '18:00', '01:30'],
    ],
    otherWeeks: [
      [tue, '17:00', '22:00'],
      [fri, '17:00', '23:00', 'No donuts behind the bar'],
    ],
  },
  {
    name: 'Marge Simpson',
    thisWeek: [
      [tue, '16:00', '21:00'],
      [wed, '16:00', '21:00'],
      [fri, '16:00', '22:00'],
    ],
    otherWeeks: [
      [tue, '16:00', '21:00'],
      [thu, '16:00', '22:00'],
    ],
  },
  {
    // Sick, from today. So his shifts are grey
    name: 'Barney Gumble',
    thisWeek: [
      [thu, '18:00', '00:00'],
      [fri, '19:00', '01:30'],
      [sat, '19:00', '02:30'],
    ],
    otherWeeks: [
      [tue, '18:00', '00:00'],
      [wed, '18:00', '01:30'],
      [sat, '18:00', '02:30'],
    ],
  },
  {
    // Never works on Saturday and Sunday
    name: 'Ned Flanders',
    week: hours([mon, tue, wed, thu, fri], allDay),
    thisWeek: [
      [tue, '17:00', '22:00'],
      [thu, '16:00', '22:00'],
    ],
    otherWeeks: [
      [wed, '16:00', '22:00'],
      [thu, '17:00', '23:00'],
    ],
  },
  {
    // Has to be home at 22:00, but works longer on Friday: a warning
    name: 'Apu Nahasapeemapetilon',
    week: hours(everyDay, { startTime: '12:00', endTime: '22:00' }),
    thisWeek: [
      [wed, '16:00', '22:00'],
      [fri, '17:00', '23:30'],
    ],
    otherWeeks: [
      [thu, '16:00', '22:00'],
      [fri, '16:00', '23:00'],
    ],
  },
  {
    name: 'Lenny Leonard',
    thisWeek: [
      [thu, '19:00', '01:30'],
      [sat, '18:00', '02:30'],
    ],
    otherWeeks: [
      [tue, '19:00', '01:30'],
      [sat, '16:00', '23:00'],
    ],
  },
  {
    // Two shifts at the same time on Saturday: a warning
    name: 'Carl Carlson',
    thisWeek: [
      [wed, '19:00', '01:30'],
      [sat, '16:00', '21:00'],
      [sat, '20:00', '02:30'],
    ],
    otherWeeks: [
      [thu, '19:00', '01:30'],
      [sat, '18:00', '02:30'],
    ],
  },
  {
    // Two shifts on Friday with a break in between
    name: 'Selma Bouvier',
    thisWeek: [
      [tue, '20:00', '01:30'],
      [fri, '16:00', '18:00'],
      [fri, '20:00', '01:30'],
    ],
    otherWeeks: [
      [wed, '20:00', '01:30'],
      [fri, '20:00', '01:30'],
    ],
  },
  {
    name: 'Patty Bouvier',
    thisWeek: [
      [wed, '17:00', '00:00'],
      [sat, '17:00', '00:00'],
    ],
    otherWeeks: [
      [thu, '17:00', '00:00'],
      [sat, '19:00', '02:30'],
    ],
  },
  {
    // Drives the school bus, so he can only work in the evening
    name: 'Otto Mann',
    week: hours([mon, tue, wed, thu, fri], { startTime: '18:00', endTime: '03:00' }).concat(hours([sat, sun], allDay)),
    thisWeek: [
      [thu, '18:00', '01:30'],
      [fri, '20:00', '01:30'],
    ],
    otherWeeks: [
      [tue, '20:00', '01:30'],
      [fri, '18:00', '01:30'],
    ],
  },
  {
    // Starts before the bar opens: a warning
    name: 'Groundskeeper Willie',
    thisWeek: [
      [tue, '14:00', '20:00'],
      [fri, '13:00', '19:00', 'Clean the cellar first'],
      [sat, '14:00', '20:00'],
    ],
    otherWeeks: [
      [wed, '14:00', '20:00'],
      [sat, '13:00', '19:00'],
    ],
  },
  {
    // Nothing planned yet
    name: 'Krusty the Clown',
    thisWeek: [],
    otherWeeks: [],
  },
]

// Emails that end with .test never exist, so nobody real can ever get one
const emailOf = (name: string) => `${name.toLowerCase().replaceAll(' ', '.')}@springfield.test`

function addDays(day: string, amount: number) {
  const date = new Date(day)
  date.setUTCDate(date.getUTCDate() + amount)

  return date.toISOString().slice(0, 10)
}

// Someone you removed in the app comes back
async function findOrInvite(input: InviteUser) {
  const [existing] = await db
    .select()
    .from(users)
    .where(and(eq(users.email, input.email), notDeleted(users)))

  return existing ?? inviteUser(input)
}

async function seed() {
  const { timezone } = await getCompany()
  const today = todayIn(timezone)
  // getUTCDay: 0 = Sunday, so this is how many days ago it was Monday
  const monday = addDays(today, -((new Date(today).getUTCDay() + 6) % 7))
  const activePositions = await db
    .select()
    .from(positions)
    .where(notDeleted(positions))
    .orderBy(asc(positions.name))

  if (activePositions.length === 0) throw new Error('Add a position on the Company page first')

  // A new database has no opening hours yet, and then every shift would have a warning
  if ((await getWeek(null)).length === 0) {
    await saveWeek(null, hours([tue, wed, thu, fri, sat], { startTime: '16:00', endTime: '01:30' }))
  }

  const ids: string[] = []

  for (const { name, role = 'user', week = hours(everyDay, allDay) } of people) {
    const { id } = await findOrInvite({ name, role, email: emailOf(name) })
    await saveWeek(id, week)
    ids.push(id)
  }

  const idOf = (name: string) => ids[people.findIndex((person) => person.name === name)]!
  const createdBy = idOf('Moe Szyslak')

  // Start over, but only for these people
  await db
    .delete(scheduleExceptions)
    .where(inArray(scheduleExceptions.userId, ids))
  await db
    .delete(shifts)
    .where(inArray(shifts.userId, ids))

  const away = { startTime: null, endTime: null }
  await addException(
    idOf('Barney Gumble'),
    { ...away, startDate: today, endDate: addDays(today, 6), reason: 'sick' },
    createdBy,
  )
  await addException(
    idOf('Homer Simpson'),
    { ...away, startDate: addDays(monday, 7 + thu), endDate: addDays(monday, 7 + sun), reason: 'holiday' },
    createdBy,
  )

  const count = await db.transaction(async (tx) => {
    const rows: (typeof shifts.$inferInsert)[] = []

    for (const [i, person] of people.entries()) {
      // Everyone has their own position, so all of them have people
      const positionId = activePositions[i % activePositions.length]!.id

      for (const week of [-1, 0, 1]) {
        for (const [day, startTime, endTime, notes = ''] of week === 0 ? person.thisWeek : person.otherWeeks) {
          const date = addDays(monday, week * 7 + day)
          // Next week is not published yet
          const status = week === 1 ? 'draft' : 'published'
          const moments = await toMoments(tx, { date, startTime, endTime })
          const publishedAt = status === 'published' ? new Date() : null
          rows.push({ userId: ids[i]!, positionId, ...moments, status, notes, createdBy, publishedAt })
        }
      }
    }

    await tx
      .insert(shifts)
      .values(rows)

    return rows.length
  })

  console.log(`Added ${people.length} people with ${count} shifts: last week, this week and next week (drafts)`)
}

onlyLocal('db:seed')

try {
  await seed()
} catch (err) {
  console.error(err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  await pool.end()
}
