import { company, type Company } from '@bardash/shared'
import { db } from '../../db/index.ts'

const details = {
  name: company.name,
  legalName: company.legalName,
  address: company.address,
  timezone: company.timezone,
}

// No `where`: the table always has one row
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
