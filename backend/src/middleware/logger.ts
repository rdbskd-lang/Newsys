import { Request, Response, NextFunction } from 'express'
import { Logger } from '../services/logger'

const logger = new Logger('RequestLogger')

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now()
  
  // Log request
  logger.debug('Incoming request', {
    method: req.method,
    url: req.url,
    userAgent: req.get('User-Agent'),
    ip: req.ip,
    bodySize: JSON.stringify(req.body).length
  })

  // Override res.end to log response
  const originalEnd = res.end
  res.end = function(chunk?: any, encoding?: any) {
    const duration = Date.now() - start
    
    // Log response
    logger.api(req.method, req.url, res.statusCode, duration)
    
    originalEnd.call(this, chunk, encoding)
  }

  next()
}