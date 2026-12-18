import { useStoredState } from '@/lib/storage'

// The order of the rows in the roster. A manager picks it by dragging the names, and only this browser remembers it
const ORDER_KEY = 'bardash:roster-order'

// The ids of the people, from top to bottom. Empty when nobody dragged a name yet: then it is A–Z
function toOrder(stored: unknown) {
  return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : undefined
}

export function useRowOrder() {
  const [order, setOrder] = useStoredState<string[]>(ORDER_KEY, [], toOrder)

  // `shown` are the rows you see now, from top to bottom. The people you don't see now (e.g. someone who only had a
  // shift in another week) keep their place behind them
  function move(shown: string[], id: string, to: number) {
    const moved = moveRow(shown, id, to)
    setOrder([...moved, ...order.filter((other) => !moved.includes(other))])
  }

  return { order, move }
}

// First the people in the saved order. Everyone else after them, in the order they already had (A–Z),
// so someone new is at the bottom
export function inOrder<T extends { id: string }>(people: T[], order: string[]) {
  const rankOf = (person: T) => {
    const index = order.indexOf(person.id)

    return index === -1 ? order.length : index
  }

  return [...people].sort((a, b) => rankOf(a) - rankOf(b))
}

// The list after you move one id to another place. `to` counts the places between the rows: 0 is above the first one,
// and ids.length is below the last one
export function moveRow(ids: string[], id: string, to: number) {
  const from = ids.indexOf(id)
  const others = ids.filter((other) => other !== id)
  // Lower down, everything moves up by one when it leaves its old place
  const place = to > from ? to - 1 : to

  return [...others.slice(0, place), id, ...others.slice(place)]
}
