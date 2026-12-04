import type { HoursOwner } from '@bardash/shared'
import type { DbUser } from '../../db/index.ts'
import { getHoursOfPeople } from '../hours/hours.service.ts'
import { listUsers } from '../users/users.service.ts'

// The same people as on the People page, with their hours
export async function listAvailability(currentUser: DbUser): Promise<HoursOwner[]> {
  const people = await listUsers(currentUser)
  const hours = await getHoursOfPeople(people.map((person) => person.id))

  return people.map(({ id, name }) => ({
    id,
    name,
    week: hours.weekOf(id),
    exceptions: hours.exceptionsOf(id),
  }))
}
