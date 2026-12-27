import { isOver, type ShiftChange, type ToldShift } from '@bardash/shared'

// The difference between what someone was told and what is true now. The steps in between don't count:
// moved and moved back is no change. A shift that is over doesn't count either: an email comes too late.
// `now` is on the bar's clock
export function changesBetween(told: ToldShift[], current: ToldShift[], now: string): ShiftChange[] {
  const changes: ShiftChange[] = []

  for (const shift of current) {
    const before = told.find((other) => other.id === shift.id)

    if (!before) {
      changes.push({ kind: 'new', shift })
    } else if (!isSame(before, shift)) {
      changes.push({ kind: 'changed', before, shift })
    }
  }

  for (const shift of told) {
    if (!current.some((other) => other.id === shift.id)) changes.push({ kind: 'cancelled', shift })
  }

  return changes
    .filter((change) => {
      const versions = change.kind === 'changed' ? [change.before, change.shift] : [change.shift]

      return versions.some((shift) => !isOver(shift, now))
    })
    .sort((a, b) => startOf(a.shift).localeCompare(startOf(b.shift)))
}

function startOf({ date, startTime }: ToldShift) {
  return `${date} ${startTime}`
}

function isSame(a: ToldShift, b: ToldShift) {
  return (
    a.date === b.date &&
    a.startTime === b.startTime &&
    a.endTime === b.endTime &&
    // Not the name: a new name for a position is not news
    a.position.id === b.position.id &&
    a.notes === b.notes
  )
}
