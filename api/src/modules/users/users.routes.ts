import { Router } from 'express'
import { z } from 'zod'
import { inviteUserSchema, updateUserSchema } from '@bardash/shared'
import { requirePermission } from '../../lib/auth.ts'
import { createPasswordLink } from '../auth/password.service.ts'
import {
  checkMayGiveRole,
  deleteUser,
  getVisibleUser,
  inviteUser,
  listUsers,
  toUserResponse,
  updateUser,
} from './users.service.ts'

export const usersRoutes = Router()

// Everything below is only for people who may manage users
usersRoutes.use(requirePermission('users'))

const idSchema = z.uuid()

usersRoutes.get('/', async (req, res) => {
  const users = await listUsers(req.user!)
  res.json({ data: users.map(toUserResponse) })
})

usersRoutes.post('/', async (req, res) => {
  const input = inviteUserSchema.parse(req.body)
  checkMayGiveRole(input.role, req.user!)
  const user = await inviteUser(input)
  res.status(201).json(toUserResponse(user))
})

usersRoutes.patch('/:id', async (req, res) => {
  const user = await updateUser(idSchema.parse(req.params.id), updateUserSchema.parse(req.body), req.user!)
  res.json(toUserResponse(user))
})

usersRoutes.delete('/:id', async (req, res) => {
  await deleteUser(idSchema.parse(req.params.id), req.user!)
  res.status(204).end()
})

// A one-time link where this user chooses a password. The admin sends it on themselves
usersRoutes.post('/:id/password-link', async (req, res) => {
  const user = await getVisibleUser(idSchema.parse(req.params.id), req.user!)
  const { url, expiresAt } = await createPasswordLink(user.id)
  res.status(201).json({ url, expiresAt: expiresAt.toISOString() })
})
