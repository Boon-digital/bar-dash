import { pino } from 'pino'
import { env } from './env.ts'

// Readable logs locally, JSON logs on Railway (easy to search)
export const logger = pino({
  level: env.LOG_LEVEL,
  transport: env.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
})
