import { Router } from 'express'
import { z } from 'zod'
import { positionInputSchema } from '@bardash/shared'
import { requireAuth, requirePermission } from '../../lib/auth.ts'
import { addPosition, listPositions, removePosition, updatePosition } from './positions.service.ts'

export const positionsRoutes = Router()

const idSchema = z.uuid()

// Everyone who is logged in may read them: the roster shows every shift in the color of its position
positionsRoutes.get('/', requireAuth, async (_req, res) => {
  res.json({ data: await listPositions() })
})

// Everything below is only for people who may change the company
positionsRoutes.use(requirePermission('company'))

positionsRoutes.post('/', async (req, res) => {
  res.status(201).json(await addPosition(positionInputSchema.parse(req.body)))
})

positionsRoutes.put('/:id', async (req, res) => {
  res.json(await updatePosition(idSchema.parse(req.params.id), positionInputSchema.parse(req.body)))
})

positionsRoutes.delete('/:id', async (req, res) => {
  await removePosition(idSchema.parse(req.params.id))
  res.status(204).end()
})
