import winston from 'winston'
import { createLogger, format, transports } from 'winston'

export class Logger {
  private logger: winston.Logger
  private serviceName: string

  constructor(serviceName: string) {
    this.serviceName = serviceName
    this.logger = createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: format.combine(
        format.timestamp({
          format: 'YYYY-MM-DD HH:mm:ss'
        }),
        format.errors({ stack: true }),
        format.json()
      ),
      defaultMeta: { service: this.serviceName },
      transports: [
        // Console transport
        new transports.Console({
          format: format.combine(
            format.colorize(),
            format.simple(),
            format.printf(({ timestamp, level, message, service, ...meta }) => {
              const metaString = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ''
              return `${timestamp} [${service}] ${level}: ${message} ${metaString}`
            })
          )
        }),
        
        // File transport for errors
        new transports.File({
          filename: 'logs/error.log',
          level: 'error',
          format: format.combine(format.timestamp(), format.json())
        }),
        
        // File transport for all logs
        new transports.File({
          filename: 'logs/combined.log',
          format: format.combine(format.timestamp(), format.json())
        })
      ],
      
      // Handle exceptions and rejections
      exceptionHandlers: [
        new transports.File({ filename: 'logs/exceptions.log' })
      ],
      rejectionHandlers: [
        new transports.File({ filename: 'logs/rejections.log' })
      ]
    })

    // Ensure logs directory exists
    this.ensureLogsDirectory()
  }

  private ensureLogsDirectory(): void {
    const fs = require('fs')
    const path = require('path')
    
    const logsDir = path.join(process.cwd(), 'logs')
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true })
    }
  }

  debug(message: string, meta?: any): void {
    this.logger.debug(message, meta)
  }

  info(message: string, meta?: any): void {
    this.logger.info(message, meta)
  }

  warn(message: string, meta?: any): void {
    this.logger.warn(message, meta)
  }

  error(message: string, meta?: any): void {
    this.logger.error(message, meta)
  }

  fatal(message: string, meta?: any): void {
    this.logger.error(`FATAL: ${message}`, meta)
  }

  // Convenience methods for different contexts
  api(method: string, url: string, statusCode: number, responseTime: number): void {
    this.info('API Request', {
      method,
      url,
      statusCode,
      responseTime: `${responseTime}ms`
    })
  }

  websocket(event: string, socketId: string, data?: any): void {
    this.info('WebSocket Event', {
      event,
      socketId,
      data
    })
  }

  sandbox(action: string, projectId: string, sandboxId?: string, meta?: any): void {
    this.info('Sandbox Action', {
      action,
      projectId,
      sandboxId,
      ...meta
    })
  }

  agent(action: string, planId: string, meta?: any): void {
    this.info('Agent Action', {
      action,
      planId,
      ...meta
    })
  }

  ai(provider: string, model: string, tokens: number, duration: number): void {
    this.info('AI Completion', {
      provider,
      model,
      tokens,
      duration: `${duration}ms`
    })
  }
}