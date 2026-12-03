import { createInsertSchema, createSelectSchema } from 'drizzle-orm/zod'
import { z } from 'zod'
import { positionColorEnum, positions } from './db/positions.ts'

export const positionColors = positionColorEnum.enumValues
export type PositionColor = (typeof positionColors)[number]

// A position as the API sends it to the browser
export const positionSchema = createSelectSchema(positions).pick({ id: true, name: true, color: true })
export type Position = z.infer<typeof positionSchema>

// What you fill in, for a new position and when you change one
export const positionInputSchema = createInsertSchema(positions, { name: z.string().trim().min(1) }).pick({
  name: true,
  color: true,
})
export type PositionInput = z.infer<typeof positionInputSchema>
