import { and, eq } from 'drizzle-orm'
import type { RequestHandler } from 'express'
import { can, users, type Permission } from '@bardash/shared'
import { db } from '../db/index.ts'
import { AppError } from './errors.ts'
import { notDeleted } from './soft-delete.ts'

// Looks up the user of the session on every API request. A deleted user is logged out right away.
export const loadUser: RequestHandler = async (req, _res, next) => {
  const userId = req.session.userId

  if (userId) {
    const [user] = await db
      .select()
      .from(users)
      .where(and(eq(users.id, userId), notDeleted(users)))

    if (user) req.user = user
  }

  next()
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.user) throw new AppError('UNAUTHORIZED', 'You are not logged in')

  next()
}

// Only for people whose role has this right (see shared/src/permissions.ts), e.g. usersRoutes.use(requirePermission('users'))
export function requirePermission(permission: Permission): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw new AppError('UNAUTHORIZED', 'You are not logged in')

    if (!can(req.user.role, permission)) throw new AppError('FORBIDDEN', 'You are not allowed to do this')

    next()
  }
}
