import { Router } from 'express'
import { z } from 'zod'
import {
  draftsInputSchema,
  hoursFromSchema,
  publishSchema,
  removeShiftSchema,
  shiftEmailSchema,
  shiftInputSchema,
  shiftPeriodSchema,
} from '@bardash/shared'
import { requirePermission } from '../../lib/auth.ts'
import { listPeopleToPlan } from '../availability/availability.service.ts'
import { addDrafts, addShift, listShifts, publishShifts, removeShift, updateShift } from './shifts.service.ts'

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
  const { emailTo } = shiftEmailSchema.parse(req.body)
  res.status(201).json(await addShift(shiftInputSchema.parse(req.body), req.realUser!.id, emailTo))
})

// Before /:id, or Express thinks "publish" is an id
shiftsRoutes.post('/publish', async (req, res) => {
  res.json(await publishShifts(publishSchema.parse(req.body), req.realUser!.id))
})

shiftsRoutes.post('/drafts', async (req, res) => {
  const { shifts } = draftsInputSchema.parse(req.body)
  res.status(201).json(await addDrafts(shifts, req.realUser!.id))
})

shiftsRoutes.put('/:id', async (req, res) => {
  const { emailTo } = shiftEmailSchema.parse(req.body)
  res.json(
    await updateShift(idSchema.parse(req.params.id), shiftInputSchema.parse(req.body), emailTo, req.realUser!.id),
  )
})

shiftsRoutes.delete('/:id', async (req, res) => {
  const { email } = removeShiftSchema.parse(req.query)
  res.json(await removeShift(idSchema.parse(req.params.id), email, req.realUser!.id))
})
