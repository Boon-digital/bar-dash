import { Router } from 'express'
import { z } from 'zod'
import { inviteUserSchema, updateUserSchema } from '@bardash/shared'
import { requirePermission } from '../../lib/auth.ts'
import { createPasswordLink } from '../auth/password.service.ts'
import { deleteUser, getActiveUser, inviteUser, listUsers, toUserResponse, updateUser } from './users.service.ts'

export const usersRoutes = Router()

// Everything below is only for people who may manage users
usersRoutes.use(requirePermission('users'))

const idSchema = z.uuid()

usersRoutes.get('/', async (_req, res) => {
  const users = await listUsers()
  res.json({ data: users.map(toUserResponse) })
})

usersRoutes.post('/', async (req, res) => {
  const user = await inviteUser(inviteUserSchema.parse(req.body))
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
  const user = await getActiveUser(idSchema.parse(req.params.id))
  const { url, expiresAt } = await createPasswordLink(user.id)
  res.status(201).json({ url, expiresAt: expiresAt.toISOString() })
})
