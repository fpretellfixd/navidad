import type { Request, Response, NextFunction } from 'express'

interface Bucket { count: number; resetAt: number }
const buckets = new Map<string, Bucket>()
let sweepAt = 0

export function rateLimit(request: Request, response: Response, next: NextFunction) {
  const now = Date.now()
  if (now >= sweepAt) {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key)
    }
    sweepAt = now + 60_000
  }
  const route = request.path.toLowerCase().replace(/\/+$/, '')
  const group = route.startsWith('/api/directory/') ? 'directory'
    : route.startsWith('/api/auth/dev/') ? 'mock'
      : route === '/api/participations' ? 'activation' : 'general'
  const limit = { directory: 30, mock: 20, activation: 20, general: 180 }[group]
  const key = `${request.ip}:${group}`
  const bucket = buckets.get(key)
  const current = !bucket || bucket.resetAt <= now ? { count: 0, resetAt: now + 60_000 } : bucket
  current.count++
  buckets.set(key, current)
  response.setHeader('RateLimit-Limit', String(limit))
  response.setHeader('RateLimit-Remaining', String(Math.max(0, limit - current.count)))
  if (current.count > limit) {
    response.setHeader('Retry-After', String(Math.ceil((current.resetAt - now) / 1000)))
    response.status(429).json({ statusCode: 429, message: 'Demasiadas solicitudes. Intenta nuevamente en unos instantes.' })
    return
  }
  next()
}
