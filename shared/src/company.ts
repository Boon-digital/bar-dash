import { createInsertSchema } from 'drizzle-orm/zod'
import { z } from 'zod'
import { company } from './db/company.ts'

// Intl throws on an unknown timezone. No fixed list: browsers and Node differ
function isTimezone(value: string) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value })

    return true
  } catch {
    return false
  }
}

export const companySchema = createInsertSchema(company, {
  name: z.string().trim().min(1),
  legalName: z.string().trim(),
  address: z.string().trim(),
  timezone: z.string().refine(isTimezone),
}).pick({ name: true, legalName: true, address: true, timezone: true })
export type Company = z.infer<typeof companySchema>
