import { Router } from 'express'
import { checkHealth } from './health.service.ts'

export const healthRoutes = Router()

healthRoutes.get('/', async (_req, res) => {
  res.json(await checkHealth())
})
