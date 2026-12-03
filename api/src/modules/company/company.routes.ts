import { Router } from 'express'
import { companySchema } from '@bardash/shared'
import { requireAuth, requirePermission } from '../../lib/auth.ts'
import { getCompany, updateCompany } from './company.service.ts'

export const companyRoutes = Router()

// Everyone who is logged in may read it: the roster needs the name and the timezone
companyRoutes.get('/', requireAuth, async (_req, res) => {
  res.json(await getCompany())
})

companyRoutes.put('/', requirePermission('company'), async (req, res) => {
  res.json(await updateCompany(companySchema.parse(req.body)))
})
