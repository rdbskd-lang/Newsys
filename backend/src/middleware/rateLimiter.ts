import { Request, Response, NextFunction } from 'express'
import { createError } from './errorHandler'

interface RateLimitEntry {
  count: number
  resetTime: number
}

const rateLimitStore = new Map<string, RateLimitEntry>()

export function rateLimiter(req: Request, res: Response, next: NextFunction): void {
  const clientId = getClientId(req)
  const now = Date.now()
  const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000') // 1 minute
  const maxRequests = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100') // 100 requests per minute

  // Clean up expired entries
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now > entry.resetTime) {
      rateLimitStore.delete(key)
    }
  }

  // Get or create rate limit entry
  let entry = rateLimitStore.get(clientId)
  if (!entry) {
    entry = {
      count: 1,
      resetTime: now + windowMs
    }
    rateLimitStore.set(clientId, entry)
  } else {
    // Reset if window has passed
    if (now > entry.resetTime) {
      entry.count = 1
      entry.resetTime = now + windowMs
    } else {
      entry.count++
    }
  }

  // Check if limit exceeded
  if (entry.count > maxRequests) {
    res.set({
      'Retry-After': Math.ceil((entry.resetTime - now) / 1000)
    })
    throw createError('Rate limit exceeded', 429)
  }

  // Set rate limit headers
  res.set({
    'X-RateLimit-Limit': maxRequests.toString(),
    'X-RateLimit-Remaining': Math.max(0, maxRequests - entry.count).toString(),
    'X-RateLimit-Reset': Math.ceil(entry.resetTime / 1000).toString()
  })

  next()
}

function getClientId(req: Request): string {
  // Use IP address as client identifier
  const forwarded = req.get('X-Forwarded-For')
  const realIp = req.get('X-Real-IP')
  const remoteAddress = req.socket.remoteAddress

  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  
  if (realIp) {
    return realIp
  }
  
  return remoteAddress || 'unknown'
}