import { and, asc, eq, sql } from 'drizzle-orm'
import { positions, type Position, type PositionInput } from '@bardash/shared'
import { db } from '../../db/index.ts'
import { AppError } from '../../lib/errors.ts'
import { notDeleted } from '../../lib/soft-delete.ts'

// Only these fields go to the browser
const fields = { id: positions.id, name: positions.name, color: positions.color }

export function listPositions(): Promise<Position[]> {
  return db
    .select(fields)
    .from(positions)
    .where(notDeleted(positions))
    .orderBy(asc(positions.name))
}

// A position that was removed before comes back, with the color you pick now. So its old shifts and the new ones
// belong to the same position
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

  // You may save a position without changing its name
  if (sameName && sameName.id !== id) {
    // One that was removed is not in the list any more, but still has its name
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

// Shifts that have this position keep it. You only can't pick it for new ones any more
export async function removePosition(id: string) {
  await db.transaction(async (tx) => {
    // for('update'): locks these rows until we are done. Otherwise two people who remove the last two positions
    // at the same moment would both see that there is still one left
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

// Also finds removed ones. "bar" finds "Bar"
async function findByName(name: string) {
  const [position] = await db
    .select()
    .from(positions)
    .where(eq(sql`lower(${positions.name})`, sql`lower(${name})`))

  return position
}
