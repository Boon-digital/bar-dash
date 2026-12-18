import { useState } from 'react'

// Small things we remember in this browser, e.g. the theme. A browser can block this, so it must never break the app

export function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Not remembered, but it still works for this visit
  }
}

export function read(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

// Like useState, but this browser remembers the value, as JSON. What is stored can be old or wrong, so `parse` checks
// it: it gives undefined when you can't use it, and then you get `initial`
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
    // Something else is in there
    return undefined
  }
}
