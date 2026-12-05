import { Router } from 'express'
import { z } from 'zod'
import { hoursFromSchema, openingExceptionInputSchema, openingWeekSchema } from '@bardash/shared'
import { requireAuth, requirePermission } from '../../lib/auth.ts'
import {
  addException,
  getWeek,
  listExceptions,
  removeException,
  saveWeek,
  updateException,
} from '../hours/hours.service.ts'

export const openingHoursRoutes = Router()

const idSchema = z.uuid()
// null = the hours of the bar, and not of a person (see hours.service.ts)
const bar = null

// Everyone who is logged in may read them: the roster shows when the bar is open
openingHoursRoutes.get('/week', requireAuth, async (_req, res) => {
  res.json({ data: await getWeek(bar) })
})

// Today and later, or from another date: /api/opening-hours/exceptions?from=2026-11-30
openingHoursRoutes.get('/exceptions', requireAuth, async (req, res) => {
  const { from } = hoursFromSchema.parse(req.query)
  res.json({ data: await listExceptions(bar, from) })
})

// Everything below is only for people who may change the company
openingHoursRoutes.use(requirePermission('company'))

openingHoursRoutes.put('/week', async (req, res) => {
  res.json({ data: await saveWeek(bar, openingWeekSchema.parse(req.body)) })
})

openingHoursRoutes.post('/exceptions', async (req, res) => {
  res.status(201).json(await addException(bar, openingExceptionInputSchema.parse(req.body), req.realUser!.id))
})

openingHoursRoutes.put('/exceptions/:id', async (req, res) => {
  res.json(await updateException(bar, idSchema.parse(req.params.id), openingExceptionInputSchema.parse(req.body)))
})

openingHoursRoutes.delete('/exceptions/:id', async (req, res) => {
  await removeException(bar, idSchema.parse(req.params.id))
  res.status(204).end()
})
