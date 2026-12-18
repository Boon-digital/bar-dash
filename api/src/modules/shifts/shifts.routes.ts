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

// The body is a shift, plus `emailTo`: who gets an email about it (see shiftEmailSchema)
shiftsRoutes.post('/', async (req, res) => {
  const { emailTo } = shiftEmailSchema.parse(req.body)
  res.status(201).json(await addShift(shiftInputSchema.parse(req.body), req.realUser!.id, emailTo))
})

// All drafts of these days at once, e.g. { from: '2026-12-14', to: '2026-12-20', email: true } for a week.
// Before /:id, or Express would think "publish" is the id of a shift
shiftsRoutes.post('/publish', async (req, res) => {
  res.json(await publishShifts(publishSchema.parse(req.body), req.realUser!.id))
})

// Copy last week: { shifts: [...] } without a status, because they all become drafts. Gives back { added: 12 }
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

// For example /api/shifts/<id>?email=true: the person gets an email that it is cancelled
shiftsRoutes.delete('/:id', async (req, res) => {
  const { email } = removeShiftSchema.parse(req.query)
  res.json(await removeShift(idSchema.parse(req.params.id), email, req.realUser!.id))
})
