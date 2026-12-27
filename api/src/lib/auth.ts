import { and, eq } from 'drizzle-orm'
import type { Request, RequestHandler } from 'express'
import { can, canImpersonate, users, type Permission } from '@bardash/shared'
import { db } from '../db/index.ts'
import type { DbUser } from '../modules/users/users.service.ts'
import { AppError } from './errors.ts'
import { notDeleted } from './soft-delete.ts'

// A deleted user is logged out right away
export const loadUser: RequestHandler = async (req, _res, next) => {
  const realUser = await findUser(req.session.userId)

  if (realUser) {
    req.realUser = realUser
    req.user = (await findImpersonatedUser(req, realUser)) ?? realUser
  }

  next()
}

// Impersonated user. Falls back to the developer when that is no longer allowed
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

export function requirePermission(permission: Permission): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) throw new AppError('UNAUTHORIZED', 'You are not logged in')

    if (!can(req.user.role, permission)) throw new AppError('FORBIDDEN', 'You are not allowed to do this')

    next()
  }
}
