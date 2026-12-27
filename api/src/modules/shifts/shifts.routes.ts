import { Router } from 'express'
import { z } from 'zod'
import {
  hoursFromSchema,
  shiftInputSchema,
  shiftPeriodSchema,
  shiftsInputSchema,
  weekInputSchema,
} from '@bardash/shared'
import { requirePermission } from '../../lib/auth.ts'
import { listPeopleToPlan } from '../availability/availability.service.ts'
import { addShift, addShifts, listShifts, publishWeek, removeShift, updateShift } from './shifts.service.ts'
import { getWeekStatus, sendUpdates } from './week-updates.ts'

export const shiftsRoutes = Router()

const idSchema = z.uuid()

shiftsRoutes.get('/', requirePermission('roster.view'), async (req, res) => {
  res.json({ data: await listShifts(shiftPeriodSchema.parse(req.query), req.user!) })
})

shiftsRoutes.use(requirePermission('roster.manage'))

shiftsRoutes.get('/people', async (req, res) => {
  const { from } = hoursFromSchema.parse(req.query)
  res.json({ data: await listPeopleToPlan(req.user!, from) })
})

shiftsRoutes.post('/', async (req, res) => {
  res.status(201).json(await addShift(shiftInputSchema.parse(req.body), req.realUser!.id))
})

// Before /:id, or Express thinks "publish" is an id
shiftsRoutes.post('/publish', async (req, res) => {
  const { day } = weekInputSchema.parse(req.body)
  await publishWeek(day, req.realUser!.id)
  res.status(204).end()
})

shiftsRoutes.get('/week', async (req, res) => {
  const { day } = weekInputSchema.parse(req.query)
  res.json(await getWeekStatus(day))
})

// The only route that emails the roster
shiftsRoutes.post('/updates', async (req, res) => {
  const { day } = weekInputSchema.parse(req.body)
  res.json(await sendUpdates(day, req.realUser!.id))
})

shiftsRoutes.post('/batch', async (req, res) => {
  const { shifts } = shiftsInputSchema.parse(req.body)
  res.status(201).json(await addShifts(shifts, req.realUser!.id))
})

shiftsRoutes.put('/:id', async (req, res) => {
  res.json(await updateShift(idSchema.parse(req.params.id), shiftInputSchema.parse(req.body)))
})

shiftsRoutes.delete('/:id', async (req, res) => {
  await removeShift(idSchema.parse(req.params.id))
  res.status(204).end()
})
