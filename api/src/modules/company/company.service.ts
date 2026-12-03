import { company, type Company } from '@bardash/shared'
import { db } from '../../db/index.ts'

// Only these fields go to the browser
const details = {
  name: company.name,
  legalName: company.legalName,
  address: company.address,
  timezone: company.timezone,
}

// No `where` in this file: the table always has exactly one row (see shared/src/db/company.ts)
export async function getCompany(): Promise<Company> {
  const [row] = await db
    .select(details)
    .from(company)

  return row!
}

export async function updateCompany(input: Company): Promise<Company> {
  const [updated] = await db
    .update(company)
    .set(input)
    .returning(details)

  return updated!
}
