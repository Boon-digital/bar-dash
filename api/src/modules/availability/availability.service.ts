import { canBePlanned, type HoursOwner } from '@bardash/shared'
import type { DbUser } from '../../db/index.ts'
import { getHoursOfPeople } from '../hours/hours.service.ts'
import { listUsers } from '../users/users.service.ts'

export async function listAvailability(currentUser: DbUser): Promise<HoursOwner[]> {
  return addHours(await listUsers(currentUser))
}

export async function listPeopleToPlan(currentUser: DbUser, from?: string): Promise<HoursOwner[]> {
  const people = await listUsers(currentUser)

  return addHours(
    people.filter((person) => canBePlanned(person.role)),
    from,
  )
}

async function addHours(people: DbUser[], from?: string): Promise<HoursOwner[]> {
  const hours = await getHoursOfPeople(
    people.map((person) => person.id),
    from,
  )

  return people.map(({ id, name }) => ({
    id,
    name,
    week: hours.weekOf(id),
    exceptions: hours.exceptionsOf(id),
  }))
}
