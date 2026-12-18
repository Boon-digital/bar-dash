import type { Shift, ShiftInput } from '@bardash/shared'

export function emailPlan(shift: Shift | undefined, values: ShiftInput, markSick: boolean) {
  const before = shift?.status === 'published' ? shift : undefined

  if (!before) return { to: values.status === 'published' ? [values.userId].filter(Boolean) : [], byDefault: true }

  const samePerson = before.person.id === values.userId
  // Marking Lisa sick: she told you, so no email for her
  const to = [...(markSick ? [] : [before.person.id]), ...(samePerson ? [] : [values.userId])].filter(Boolean)

  if (!samePerson) return { to, byDefault: true }

  const isMoved =
    before.date !== values.date ||
    before.startTime !== values.startTime ||
    before.endTime !== values.endTime ||
    before.position.id !== values.positionId

  if (isMoved) return { to, byDefault: true }

  return { to: before.notes === values.notes.trim() ? [] : to, byDefault: false }
}
