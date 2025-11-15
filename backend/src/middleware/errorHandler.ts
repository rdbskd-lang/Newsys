import { Request, Response, NextFunction } from 'express'
import { Logger } from '../services/logger'

const logger = new Logger('ErrorHandler')

export interface AppError extends Error {
  statusCode?: number
  status?: string
  isOperational?: boolean
}

export function errorHandler(
  error: AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  let statusCode = error.statusCode || 500
  let message = error.message || 'Internal Server Error'

  // Log error
  logger.error('Request error', {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    statusCode
  })

  // Handle specific error types
  if (error.name === 'ValidationError') {
    statusCode = 400
    message = 'Validation Error'
  }

  if (error.name === 'CastError') {
    statusCode = 400
    message = 'Invalid ID format'
  }

  if (error.name === 'JsonWebTokenError') {
    statusCode = 401
    message = 'Invalid token'
  }

  if (error.name === 'TokenExpiredError') {
    statusCode = 401
    message = 'Token expired'
  }

  // Don't leak error details in production
  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    message = 'Something went wrong'
  }

  res.status(statusCode).json({
    error: {
      message,
      status: statusCode < 500 ? 'Client Error' : 'Server Error',
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    }
  })
}

export function asyncErrorHandler(fn: Function) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

export function createError(message: string, statusCode: number = 500): AppError {
  const error = new Error(message) as AppError
  error.statusCode = statusCode
  error.isOperational = true
  return error
}