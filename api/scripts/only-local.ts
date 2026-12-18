import { env } from '../src/lib/env.ts'

export function onlyLocal(command: string) {
  const host = new URL(env.DATABASE_URL).hostname

  if (['localhost', '127.0.0.1'].includes(host)) return

  console.error(`${command} only works on a database on your own computer, not on ${host}`)
  process.exit(1)
}
