import { useState } from 'react'

// A browser can block storage, so it must never break the app

export function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Blocked storage: not remembered, it still works for this visit
  }
}

export function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

// `parse` checks old or wrong values: undefined = use `initial`
export function useStoredState<T>(key: string, initial: T, parse: (stored: unknown) => T | undefined) {
  const [value, setValue] = useState(() => parse(readJson(key)) ?? initial)

  function change(next: T) {
    store(key, JSON.stringify(next))
    setValue(next)
  }

  return [value, change] as const
}

function readJson(key: string): unknown {
  try {
    return JSON.parse(read(key) ?? 'null')
  } catch {
    return undefined
  }
}
