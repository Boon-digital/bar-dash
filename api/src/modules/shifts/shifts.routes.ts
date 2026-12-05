import { Router } from 'express'
import { z } from 'zod'
import { hoursFromSchema, shiftInputSchema, shiftPeriodSchema } from '@bardash/shared'
import { requirePermission } from '../../lib/auth.ts'
import { listPeopleToPlan } from '../availability/availability.service.ts'
import { addShift, listShifts, removeShift, updateShift } from './shifts.service.ts'

export const shiftsRoutes = Router()

const idSchema = z.uuid()

// For example /api/shifts?from=2026-12-07&to=2026-12-13. The staff only get the published ones
shiftsRoutes.get('/', requirePermission('roster.view'), async (req, res) => {
  res.json({ data: await listShifts(shiftPeriodSchema.parse(req.query), req.user!) })
})

// Everything below is only for people who may change the roster
shiftsRoutes.use(requirePermission('roster.manage'))

// Who can have a shift, and when they can work. Not for the staff, because the reasons are private
shiftsRoutes.get('/people', async (req, res) => {
  const { from } = hoursFromSchema.parse(req.query)
  res.json({ data: await listPeopleToPlan(req.user!, from) })
})

shiftsRoutes.post('/', async (req, res) => {
  res.status(201).json(await addShift(shiftInputSchema.parse(req.body), req.realUser!.id))
})

shiftsRoutes.put('/:id', async (req, res) => {
  res.json(await updateShift(idSchema.parse(req.params.id), shiftInputSchema.parse(req.body)))
})

shiftsRoutes.delete('/:id', async (req, res) => {
  await removeShift(idSchema.parse(req.params.id))
  res.status(204).end()
})
