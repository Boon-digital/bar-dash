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
// null = the bar
const bar = null

openingHoursRoutes.get('/week', requireAuth, async (_req, res) => {
  res.json({ data: await getWeek(bar) })
})

openingHoursRoutes.get('/exceptions', requireAuth, async (req, res) => {
  const { from } = hoursFromSchema.parse(req.query)
  res.json({ data: await listExceptions(bar, from) })
})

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
