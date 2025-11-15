import { Request, Response } from 'express'
import { DatabaseService } from '../services/database'
import { DockerService } from '../services/docker'
import { AIService } from '../services/ai'
import { Logger } from '../services/logger'

const logger = new Logger('HealthCheck')

export async function healthCheck(req: Request, res: Response): Promise<void> {
  const health = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
    checks: {
      database: 'unknown',
      docker: 'unknown',
      ai: 'unknown',
      memory: 'unknown'
    }
  }

  try {
    // Check database
    const db = new DatabaseService()
    health.checks.database = await db.healthCheck() ? 'healthy' : 'unhealthy'

    // Check Docker
    const docker = new DockerService()
    await docker.testConnection()
    health.checks.docker = 'healthy'

    // Check AI service
    const ai = new AIService()
    const providers = await ai.getProviders()
    const availableProviders = providers.filter(p => p.available)
    health.checks.ai = availableProviders.length > 0 ? 'healthy' : 'no providers configured'

    // Check memory usage
    const memoryUsage = process.memoryUsage()
    health.checks.memory = `${Math.round(memoryUsage.heapUsed / 1024 / 1024)}MB`

    // Set overall status
    const allHealthy = Object.values(health.checks).every(check => check === 'healthy')
    health.status = allHealthy ? 'healthy' : 'degraded'

    const statusCode = allHealthy ? 200 : 503
    res.status(statusCode).json(health)

  } catch (error) {
    logger.error('Health check failed:', error)
    
    health.status = 'unhealthy'
    health.checks.database = 'error'
    health.checks.docker = 'error'
    health.checks.ai = 'error'
    health.checks.memory = 'error'

    res.status(503).json(health)
  }
}