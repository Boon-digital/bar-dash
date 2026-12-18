import { useStoredState } from '@/lib/storage'

// Only this browser remembers it
const ORDER_KEY = 'bardash:roster-order'

// Empty = A–Z
function toOrder(stored: unknown) {
  return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : undefined
}

export function useRowOrder() {
  const [order, setOrder] = useStoredState<string[]>(ORDER_KEY, [], toOrder)

  // People not shown now keep their place behind them
  function move(shown: string[], id: string, to: number) {
    const moved = moveRow(shown, id, to)
    setOrder([...moved, ...order.filter((other) => !moved.includes(other))])
  }

  return { order, move }
}

export function inOrder<T extends { id: string }>(people: T[], order: string[]) {
  const rankOf = (person: T) => {
    const index = order.indexOf(person.id)

    return index === -1 ? order.length : index
  }

  return [...people].sort((a, b) => rankOf(a) - rankOf(b))
}

// `to` is the gap between rows: 0 = above the first, ids.length = below the last
export function moveRow(ids: string[], id: string, to: number) {
  const from = ids.indexOf(id)
  const others = ids.filter((other) => other !== id)
  // Lower down, everything moves up one when it leaves
  const place = to > from ? to - 1 : to

  return [...others.slice(0, place), id, ...others.slice(place)]
}
