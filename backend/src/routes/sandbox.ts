import express from 'express'
import { z } from 'zod'
import { asyncErrorHandler, createError } from '../middleware/errorHandler'
import { DockerService } from '../services/docker'
import { Logger } from '../services/logger'

const router = express.Router()
const logger = new Logger('SandboxAPI')
const docker = new DockerService()

// Validation schemas
const createSandboxSchema = z.object({
  projectId: z.string(),
  projectName: z.string(),
  runtime: z.enum(['node', 'python', 'go', 'java']),
  cpuLimit: z.number().min(256).max(4096).default(1024),
  memoryLimit: z.number().min(512).max(8192).default(2048),
  allowNetwork: z.boolean().default(true),
  workingDirectory: z.string().optional(),
  environment: z.record(z.string()).default({})
})

const executeCommandSchema = z.object({
  sandboxId: z.string(),
  command: z.string().min(1),
  workingDirectory: z.string().optional(),
  timeout: z.number().min(1000).max(300000).default(30000)
})

// POST /api/sandbox/create - Create sandbox container
router.post('/create', asyncErrorHandler(async (req, res) => {
  const config = createSandboxSchema.parse(req.body)
  
  const sandbox = await docker.createSandbox(config)
  
  logger.sandbox('created', config.projectId, sandbox.id, {
    runtime: config.runtime,
    port: sandbox.hostPort
  })
  
  res.status(201).json({
    success: true,
    data: sandbox,
    message: 'Sandbox created successfully'
  })
}))

// POST /api/sandbox/start - Start command in sandbox
router.post('/start', asyncErrorHandler(async (req, res) => {
  const { sandboxId, command, workingDirectory, timeout } = executeCommandSchema.parse(req.body)
  
  const sandbox = docker.getSandbox(sandboxId)
  if (!sandbox) {
    throw createError('Sandbox not found', 404)
  }

  if (sandbox.status !== 'running') {
    throw createError('Sandbox is not running', 400)
  }

  // Execute command with timeout
  const executePromise = docker.executeCommand(sandboxId, command, workingDirectory)
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Command timeout')), timeout)
  )

  try {
    const result = await Promise.race([executePromise, timeoutPromise])
    
    logger.sandbox('command_executed', sandbox.projectId, sandboxId, { command, exitCode: result.exitCode })
    
    res.json({
      success: true,
      data: {
        sandboxId,
        command,
        result,
        workingDirectory
      }
    })
  } catch (error: any) {
    logger.sandbox('command_failed', sandbox.projectId, sandboxId, { command, error: error.message })
    
    res.status(500).json({
      success: false,
      error: error.message,
      data: {
        sandboxId,
        command,
        workingDirectory
      }
    })
  }
}))

// POST /api/sandbox/stop - Stop sandbox container
router.post('/stop', asyncErrorHandler(async (req, res) => {
  const { sandboxId } = req.body
  
  const sandbox = docker.getSandbox(sandboxId)
  if (!sandbox) {
    throw createError('Sandbox not found', 404)
  }

  await docker.stopSandbox(sandboxId)
  
  logger.sandbox('stopped', sandbox.projectId, sandboxId)
  
  res.json({
    success: true,
    message: 'Sandbox stopped successfully'
  })
}))

// DELETE /api/sandbox/:sandboxId - Remove sandbox container
router.delete('/:sandboxId', asyncErrorHandler(async (req, res) => {
  const { sandboxId } = req.params
  
  const sandbox = docker.getSandbox(sandboxId)
  if (!sandbox) {
    throw createError('Sandbox not found', 404)
  }

  await docker.removeSandbox(sandboxId)
  
  logger.sandbox('removed', sandbox.projectId, sandboxId)
  
  res.json({
    success: true,
    message: 'Sandbox removed successfully'
  })
}))

// GET /api/sandbox/:sandboxId - Get sandbox details
router.get('/:sandboxId', asyncErrorHandler(async (req, res) => {
  const { sandboxId } = req.params
  
  const sandbox = docker.getSandbox(sandboxId)
  if (!sandbox) {
    throw createError('Sandbox not found', 404)
  }

  res.json({
    success: true,
    data: sandbox
  })
}))

// GET /api/sandbox/:sandboxId/logs - Get sandbox logs
router.get('/:sandboxId/logs', asyncErrorHandler(async (req, res) => {
  const { sandboxId } = req.params
  const { tail = '1000' } = req.query
  
  const sandbox = docker.getSandbox(sandboxId)
  if (!sandbox) {
    throw createError('Sandbox not found', 404)
  }

  const logs = await docker.getLogs(sandboxId, parseInt(tail as string))
  
  logger.sandbox('logs_retrieved', sandbox.projectId, sandboxId, { tail })
  
  res.json({
    success: true,
    data: {
      sandboxId,
      logs,
      tail: parseInt(tail as string)
    }
  })
}))

// GET /api/sandbox/:sandboxId/stats - Get sandbox resource stats
router.get('/:sandboxId/stats', asyncErrorHandler(async (req, res) => {
  const { sandboxId } = req.params
  
  const sandbox = docker.getSandbox(sandboxId)
  if (!sandbox) {
    throw createError('Sandbox not found', 404)
  }

  const stats = await docker.getContainerStats(sandboxId)
  
  logger.sandbox('stats_retrieved', sandbox.projectId, sandboxId)
  
  res.json({
    success: true,
    data: {
      sandboxId,
      stats,
      timestamp: new Date().toISOString()
    }
  })
}))

// GET /api/sandbox/project/:projectId - Get all sandboxes for a project
router.get('/project/:projectId', asyncErrorHandler(async (req, res) => {
  const { projectId } = req.params
  
  const sandboxes = docker.getSandboxesByProject(projectId)
  
  res.json({
    success: true,
    data: sandboxes,
    count: sandboxes.length
  })
}))

// POST /api/sandbox/project/:projectId/run - Run a project in sandbox
router.post('/project/:projectId/run', asyncErrorHandler(async (req, res) => {
  const { projectId } = req.params
  const { runtime = 'node', environment = {} } = req.body
  
  // Get project info
  // For now, use basic project info - in real implementation, you'd fetch from DB
  
  const sandboxConfig = {
    projectId,
    projectName: `project-${projectId}`,
    runtime: runtime as any,
    cpuLimit: 1024,
    memoryLimit: 2048,
    allowNetwork: true,
    environment
  }

  const sandbox = await docker.createSandbox(sandboxConfig)
  
  // Execute default run command based on runtime
  let runCommand = 'npm start'
  if (runtime === 'python') {
    runCommand = 'python main.py'
  } else if (runtime === 'go') {
    runCommand = 'go run .'
  } else if (runtime === 'java') {
    runCommand = 'java -cp . Main'
  }

  const result = await docker.executeCommand(sandbox.id, runCommand)
  
  logger.sandbox('project_run', projectId, sandbox.id, { runtime, command: runCommand })
  
  res.json({
    success: true,
    data: {
      sandbox,
      runCommand,
      result,
      projectId,
      runtime
    },
    message: 'Project started successfully'
  })
}))

// POST /api/sandbox/project/:projectId/stop - Stop all sandboxes for a project
router.post('/project/:projectId/stop', asyncErrorHandler(async (req, res) => {
  const { projectId } = req.params
  
  const sandboxes = docker.getSandboxesByProject(projectId)
  
  const stopPromises = sandboxes.map(sandbox => 
    docker.stopSandbox(sandbox.id).catch(error => 
      logger.error(`Failed to stop sandbox ${sandbox.id}:`, error)
    )
  )
  
  await Promise.all(stopPromises)
  
  logger.sandbox('project_stopped', projectId)
  
  res.json({
    success: true,
    message: `Stopped ${sandboxes.length} sandbox(es) for project ${projectId}`
  })
}))

// GET /api/sandbox - List all sandboxes
router.get('/', asyncErrorHandler(async (req, res) => {
  const sandboxes = docker.getAllSandboxes()
  
  res.json({
    success: true,
    data: sandboxes,
    count: sandboxes.length
  })
}))

// POST /api/sandbox/cleanup - Clean up stopped sandboxes
router.post('/cleanup', asyncErrorHandler(async (req, res) => {
  const sandboxes = docker.getAllSandboxes()
  const stoppedSandboxes = sandboxes.filter(s => s.status === 'stopped')
  
  const cleanupPromises = stoppedSandboxes.map(sandbox => 
    docker.removeSandbox(sandbox.id).catch(error => 
      logger.error(`Failed to remove sandbox ${sandbox.id}:`, error)
    )
  )
  
  await Promise.all(cleanupPromises)
  
  logger.info(`Cleaned up ${stoppedSandboxes.length} stopped sandbox(es)`)
  
  res.json({
    success: true,
    message: `Cleaned up ${stoppedSandboxes.length} stopped sandbox(es)`,
    data: {
      cleaned: stoppedSandboxes.map(s => s.id)
    }
  })
}))

// GET /api/sandbox/images - List available runtime images
router.get('/images', asyncErrorHandler(async (req, res) => {
  const images = [
    {
      runtime: 'node',
      image: 'node:18-alpine',
      description: 'Node.js 18 Alpine Linux',
      defaultCommand: 'npm start'
    },
    {
      runtime: 'python',
      image: 'python:3.11-alpine',
      description: 'Python 3.11 Alpine Linux',
      defaultCommand: 'python main.py'
    },
    {
      runtime: 'go',
      image: 'golang:1.21-alpine',
      description: 'Go 1.21 Alpine Linux',
      defaultCommand: 'go run .'
    },
    {
      runtime: 'java',
      image: 'openjdk:17-alpine',
      description: 'OpenJDK 17 Alpine Linux',
      defaultCommand: 'java -cp . Main'
    }
  ]
  
  res.json({
    success: true,
    data: images
  })
}))

// GET /api/sandbox/system-info - Get Docker system information
router.get('/system-info', asyncErrorHandler(async (req, res) => {
  // This would normally call docker system info
  // For now, return mock data
  const systemInfo = {
    dockerVersion: '24.0.7',
    containers: {
      total: docker.getAllSandboxes().length,
      running: docker.getAllSandboxes().filter(s => s.status === 'running').length,
      stopped: docker.getAllSandboxes().filter(s => s.status === 'stopped').length
    },
    memory: {
      total: 16 * 1024 * 1024 * 1024, // 16GB in bytes
      available: 8 * 1024 * 1024 * 1024 // 8GB available
    },
    cpu: {
      cores: 8,
      usage: 25.5 // percentage
    },
    networks: [
      'localrepl-network',
      'bridge'
    ]
  }
  
  res.json({
    success: true,
    data: systemInfo
  })
}))

export default router