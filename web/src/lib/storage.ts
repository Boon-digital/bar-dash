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
