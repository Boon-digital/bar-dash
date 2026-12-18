import { Router, type Request } from 'express'
import { z } from 'zod'
import { availabilityExceptionInputSchema, availabilityWeekSchema } from '@bardash/shared'
import { requirePermission } from '../../lib/auth.ts'
import { addException, removeException, saveWeek, updateException } from '../hours/hours.service.ts'
import { getVisibleUser } from '../users/users.service.ts'
import { listAvailability } from './availability.service.ts'

export const availabilityRoutes = Router()

// Reading needs permission too: the reasons are private
availabilityRoutes.use(requirePermission('availability'))

const idSchema = z.uuid()

async function personIn(req: Request) {
  const person = await getVisibleUser(idSchema.parse(req.params.userId), req.user!)

  return person.id
}

availabilityRoutes.get('/', async (req, res) => {
  res.json({ data: await listAvailability(req.user!) })
})

availabilityRoutes.put('/:userId/week', async (req, res) => {
  res.json({ data: await saveWeek(await personIn(req), availabilityWeekSchema.parse(req.body)) })
})

availabilityRoutes.post('/:userId/exceptions', async (req, res) => {
  const input = availabilityExceptionInputSchema.parse(req.body)
  res.status(201).json(await addException(await personIn(req), input, req.realUser!.id))
})

availabilityRoutes.put('/:userId/exceptions/:id', async (req, res) => {
  const input = availabilityExceptionInputSchema.parse(req.body)
  res.json(await updateException(await personIn(req), idSchema.parse(req.params.id), input))
})

availabilityRoutes.delete('/:userId/exceptions/:id', async (req, res) => {
  await removeException(await personIn(req), idSchema.parse(req.params.id))
  res.status(204).end()
})
