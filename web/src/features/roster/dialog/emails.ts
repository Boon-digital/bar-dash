import type { Shift, ShiftInput } from '@bardash/shared'

// Who gets an email when you save the shift dialog, and if the checkbox starts ticked (decisions 178, 179).
// Only people who can see the shift, before or after you save: a draft is invisible to the staff.
// The API checks it again, and only emails people whose week really changed
export function emailPlan(shift: Shift | undefined, values: ShiftInput, markSick: boolean) {
  const before = shift?.status === 'published' ? shift : undefined

  // New, or still a draft: only when you publish it now. Then it is new for that person
  if (!before) return { to: values.status === 'published' ? [values.userId].filter(Boolean) : [], byDefault: true }

  const samePerson = before.person.id === values.userId
  // You mark Lisa sick: she told you herself, so she gets no email. Lisa → Tom: both do
  const to = [...(markSick ? [] : [before.person.id]), ...(samePerson ? [] : [values.userId])].filter(Boolean)

  if (!samePerson) return { to, byDefault: true }

  const isMoved =
    before.date !== values.date ||
    before.startTime !== values.startTime ||
    before.endTime !== values.endTime ||
    before.position.id !== values.positionId

  if (isMoved) return { to, byDefault: true }

  // Only the note changed: then the box is not ticked. Nothing changed at all: there is nothing to tell
  return { to: before.notes === values.notes.trim() ? [] : to, byDefault: false }
}
