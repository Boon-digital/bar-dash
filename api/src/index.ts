import { createApp } from './app.ts'
import { pool } from './db/index.ts'
import { env } from './lib/env.ts'
import { logger } from './lib/logger.ts'

const server = createApp().listen(env.PORT, (error) => {
  if (error) throw error

  logger.info(`API running on http://localhost:${env.PORT}`)
})

// On SIGTERM (Railway deploy): finish open requests, then close the database
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down')
  server.close(() => void pool.end())
})
