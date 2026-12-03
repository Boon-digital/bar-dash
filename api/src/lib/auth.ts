import { and, eq } from 'drizzle-orm'
import type { Request, RequestHandler } from 'express'
import { can, canImpersonate, users, type Permission } from '@bardash/shared'
import { db, type DbUser } from '../db/index.ts'
import { AppError } from './errors.ts'
import { notDeleted } from './soft-delete.ts'

// Looks up the user of the session on every API request. A deleted user is logged out right away.
export const loadUser: RequestHandler = async (req, _res, next) => {
  const realUser = await findUser(req.session.userId)

  if (realUser) {
    req.realUser = realUser
    req.user = (await findImpersonatedUser(req, realUser)) ?? realUser
  }

  next()
}

// Who the developer is logged in as. Nobody, if that is no longer allowed: then the developer is themselves again
async function findImpersonatedUser(req: Request, realUser: DbUser) {
  if (!req.session.impersonatedUserId) return undefined

  const user = await findUser(req.session.impersonatedUserId)

  if (user && canImpersonate(realUser.role, user.role)) return user

  delete req.session.impersonatedUserId

  return undefined
}

async function findUser(id: string | undefined) {
  if (!id) return undefined

  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, id), notDeleted(users)))

  return user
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
