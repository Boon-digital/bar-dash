import { Router } from 'express'
import { z } from 'zod'
import { openingExceptionInputSchema, openingWeekSchema } from '@bardash/shared'
import { requireAuth, requirePermission } from '../../lib/auth.ts'
import {
  addException,
  getWeek,
  listExceptions,
  removeException,
  saveWeek,
  updateException,
} from './opening-hours.service.ts'

export const openingHoursRoutes = Router()

const idSchema = z.uuid()

// Everyone who is logged in may read them: the roster shows when the bar is open
openingHoursRoutes.get('/week', requireAuth, async (_req, res) => {
  res.json({ data: await getWeek() })
})

openingHoursRoutes.get('/exceptions', requireAuth, async (_req, res) => {
  res.json({ data: await listExceptions() })
})

// Everything below is only for people who may change the company
openingHoursRoutes.use(requirePermission('company'))

openingHoursRoutes.put('/week', async (req, res) => {
  res.json({ data: await saveWeek(openingWeekSchema.parse(req.body)) })
})

openingHoursRoutes.post('/exceptions', async (req, res) => {
  res.status(201).json(await addException(openingExceptionInputSchema.parse(req.body), req.realUser!.id))
})

openingHoursRoutes.put('/exceptions/:id', async (req, res) => {
  res.json(await updateException(idSchema.parse(req.params.id), openingExceptionInputSchema.parse(req.body)))
})

openingHoursRoutes.delete('/exceptions/:id', async (req, res) => {
  await removeException(idSchema.parse(req.params.id))
  res.status(204).end()
})
