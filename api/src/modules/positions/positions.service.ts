import { and, asc, eq, sql } from 'drizzle-orm'
import { positions, type Position, type PositionInput } from '@bardash/shared'
import { db } from '../../db/index.ts'
import { AppError } from '../../lib/errors.ts'
import { notDeleted } from '../../lib/soft-delete.ts'

const fields = { id: positions.id, name: positions.name, color: positions.color }

export function listPositions(): Promise<Position[]> {
  return db
    .select(fields)
    .from(positions)
    .where(notDeleted(positions))
    .orderBy(asc(positions.name))
}

// Restores a removed position with the same name, so old shifts keep it
export async function addPosition(input: PositionInput): Promise<Position> {
  const existing = await findByName(input.name)

  if (existing && !existing.deletedAt) throw new AppError('POSITION_EXISTS', 'This position already exists')

  if (existing) {
    const [restored] = await db
      .update(positions)
      .set({ ...input, deletedAt: null })
      .where(eq(positions.id, existing.id))
      .returning(fields)

    return restored!
  }

  const [created] = await db
    .insert(positions)
    .values(input)
    .returning(fields)

  return created!
}

export async function updatePosition(id: string, input: PositionInput): Promise<Position> {
  const sameName = await findByName(input.name)

  if (sameName && sameName.id !== id) {
    if (sameName.deletedAt) throw new AppError('POSITION_WAS_REMOVED', 'This name belongs to a removed position')

    throw new AppError('POSITION_EXISTS', 'This position already exists')
  }

  const [updated] = await db
    .update(positions)
    .set(input)
    .where(and(eq(positions.id, id), notDeleted(positions)))
    .returning(fields)

  if (!updated) throw new AppError('NOT_FOUND', 'Position not found')

  return updated
}

export async function removePosition(id: string) {
  await db.transaction(async (tx) => {
    // Locks the rows, so two people can't remove the last two at once
    const current = await tx
      .select(fields)
      .from(positions)
      .where(notDeleted(positions))
      .for('update')

    if (!current.some((position) => position.id === id)) throw new AppError('NOT_FOUND', 'Position not found')

    if (current.length === 1) throw new AppError('LAST_POSITION', 'You cannot remove the last position')

    await tx
      .update(positions)
      .set({ deletedAt: new Date() })
      .where(eq(positions.id, id))
  })
}

// Case-insensitive, also finds removed ones
async function findByName(name: string) {
  const [position] = await db
    .select()
    .from(positions)
    .where(eq(sql`lower(${positions.name})`, sql`lower(${name})`))

  return position
}
