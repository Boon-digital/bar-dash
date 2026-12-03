import { createInsertSchema } from 'drizzle-orm/zod'
import { z } from 'zod'
import { company } from './db/company.ts'

// There is no fixed list to check against: browsers and Node do not always know the same names.
// So we ask JavaScript to use it. That gives an error when the timezone does not exist
function isTimezone(value: string) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value })

    return true
  } catch {
    return false
  }
}

// The details of the bar. The same fields when you read them and when you save them
export const companySchema = createInsertSchema(company, {
  name: z.string().trim().min(1),
  // These two can be empty
  legalName: z.string().trim(),
  address: z.string().trim(),
  timezone: z.string().refine(isTimezone),
}).pick({ name: true, legalName: true, address: true, timezone: true })
export type Company = z.infer<typeof companySchema>
