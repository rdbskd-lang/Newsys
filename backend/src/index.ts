import express from 'express'
import { createServer } from 'http'
import { Server as SocketIOServer } from 'socket.io'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import dotenv from 'dotenv'
import path from 'path'

// Import routes
import projectsRouter from './routes/projects'
import filesRouter from './routes/files'
import agentRouter from './routes/agent'
import aiRouter from './routes/ai'
import sandboxRouter from './routes/sandbox'

// Import WebSocket handlers
import { handleSocketConnection } from './websocket/handlers'

// Import middleware
import { errorHandler } from './middleware/errorHandler'
import { requestLogger } from './middleware/logger'
import { rateLimiter } from './middleware/rateLimiter'

// Import services
import { DatabaseService } from './services/database'
import { DockerService } from './services/docker'
import { AIService } from './services/ai'
import { Logger } from './services/logger'

// Load environment variables
dotenv.config()

const app = express()
const server = createServer(app)
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' ? false : ['http://localhost:3000'],
    methods: ['GET', 'POST']
  }
})

const PORT = process.env.PORT || 3001
const logger = new Logger('Server')

// Middleware
app.use(helmet())
app.use(compression())
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : ['http://localhost:3000'],
  credentials: true
}))
app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))
app.use(requestLogger)
app.use(rateLimiter)

// Static files
app.use('/static', express.static(path.join(__dirname, '../public')))

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  })
})

// API Routes
app.use('/api/projects', projectsRouter)
app.use('/api/files', filesRouter)
app.use('/api/agent', agentRouter)
app.use('/api/ai', aiRouter)
app.use('/api/sandbox', sandboxRouter)

// API Documentation
app.get('/api', (req, res) => {
  res.json({
    name: 'LocalRepl API',
    version: '1.0.0',
    endpoints: {
      projects: {
        'GET /api/projects': 'List all projects',
        'POST /api/projects': 'Create new project',
        'GET /api/projects/:id': 'Get project details',
        'PUT /api/projects/:id': 'Update project',
        'DELETE /api/projects/:id': 'Delete project'
      },
      files: {
        'GET /api/projects/:id/files': 'Get project files tree',
        'POST /api/projects/:id/files': 'Create/update file',
        'DELETE /api/projects/:id/files/:path': 'Delete file'
      },
      agent: {
        'POST /api/agent/plan': 'Create agent plan',
        'POST /api/agent/execute': 'Execute agent plan',
        'GET /api/agent/plans/:id': 'Get plan status',
        'POST /api/agent/stop/:id': 'Stop running plan'
      },
      ai: {
        'POST /api/ai/completion': 'Generate AI completion',
        'POST /api/ai/test': 'Test AI provider',
        'GET /api/ai/providers': 'List AI providers'
      },
      sandbox: {
        'POST /api/sandbox/create': 'Create sandbox container',
        'POST /api/sandbox/start': 'Start container command',
        'POST /api/sandbox/stop': 'Stop container',
        'GET /api/sandbox/logs/:id': 'Get container logs'
      }
    }
  })
})

// WebSocket handling
io.on('connection', (socket) => {
  handleSocketConnection(socket, io)
})

// Error handling middleware
app.use(errorHandler)

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
    availableRoutes: ['/health', '/api', '/api/projects', '/api/files', '/api/agent', '/api/ai', '/api/sandbox']
  })
})

async function startServer() {
  try {
    // Initialize services
    const databaseService = new DatabaseService()
    const dockerService = new DockerService()
    const aiService = new AIService()

    // Connect to database
    await databaseService.connect()
    logger.info('Connected to database')

    // Test Docker connection
    await dockerService.testConnection()
    logger.info('Docker connection verified')

    // Test AI service
    await aiService.testConnection()
    logger.info('AI service initialized')

    // Start server
    server.listen(PORT, () => {
      logger.info(`🚀 LocalRepl Backend Server started on port ${PORT}`)
      logger.info(`📖 API Documentation: http://localhost:${PORT}/api`)
      logger.info(`🔍 Health Check: http://localhost:${PORT}/health`)
      logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`)
      
      if (process.env.NODE_ENV !== 'production') {
        logger.info(`🔗 WebSocket: ws://localhost:${PORT}`)
      }
    })

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      logger.info('Received SIGTERM, shutting down gracefully...')
      
      server.close(async () => {
        await databaseService.disconnect()
        await dockerService.cleanup()
        logger.info('Server shutdown complete')
        process.exit(0)
      })
    })

    process.on('SIGINT', async () => {
      logger.info('Received SIGINT, shutting down gracefully...')
      
      server.close(async () => {
        await databaseService.disconnect()
        await dockerService.cleanup()
        logger.info('Server shutdown complete')
        process.exit(0)
      })
    })

  } catch (error) {
    logger.error('Failed to start server:', error)
    process.exit(1)
  }
}

// Start the server
if (require.main === module) {
  startServer()
}

export { app, server, io }