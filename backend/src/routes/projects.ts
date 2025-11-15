import express from 'express'
import { z } from 'zod'
import { asyncErrorHandler, createError } from '../middleware/errorHandler'
import { DatabaseService } from '../services/database'
import { Logger } from '../services/logger'
import { DockerService } from '../services/docker'

const router = express.Router()
const logger = new Logger('ProjectsAPI')
const db = new DatabaseService()
const docker = new DockerService()

// Validation schemas
const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().optional(),
  type: z.enum(['web_app', 'desktop_app', 'cli', 'api', 'library']),
  template: z.string().optional(),
  settings: z.object({
    runtime: z.enum(['node', 'python', 'go', 'java']),
    framework: z.string().optional(),
    dependencies: z.array(z.string()).default([]),
    buildCommand: z.string().default('npm run build'),
    runCommand: z.string().default('npm start'),
    environment: z.record(z.string()).default({})
  }).default({})
})

const updateProjectSchema = createProjectSchema.partial()

// GET /api/projects - List all projects
router.get('/', asyncErrorHandler(async (req, res) => {
  const projects = await db.getClient().project.findMany({
    include: {
      user: {
        select: { id: true, name: true, email: true }
      },
      files: {
        select: {
          id: true,
          name: true,
          path: true,
          language: true,
          size: true,
          isDirectory: true,
          createdAt: true,
          updatedAt: true
        },
        orderBy: { name: 'asc' }
      },
      _count: {
        select: { agentPlans: true }
      }
    },
    orderBy: { updatedAt: 'desc' }
  })

  logger.info(`Retrieved ${projects.length} projects`)
  
  res.json({
    success: true,
    data: projects,
    count: projects.length
  })
}))

// GET /api/projects/:id - Get project details
router.get('/:id', asyncErrorHandler(async (req, res) => {
  const { id } = req.params
  
  const project = await db.getClient().project.findUnique({
    where: { id },
    include: {
      user: {
        select: { id: true, name: true, email: true }
      },
      files: {
        orderBy: { name: 'asc' }
      },
      agentPlans: {
        orderBy: { createdAt: 'desc' },
        take: 5
      }
    }
  })

  if (!project) {
    throw createError('Project not found', 404)
  }

  logger.info(`Retrieved project ${id}`)
  
  res.json({
    success: true,
    data: project
  })
}))

// POST /api/projects - Create new project
router.post('/', asyncErrorHandler(async (req, res) => {
  const validatedData = createProjectSchema.parse(req.body)
  
  // For now, use a default user ID (LocalRepl is single-user)
  const userId = 'local-user'
  
  // Ensure user exists
  await db.getClient().user.upsert({
    where: { id: userId },
    update: {},
    create: {
      id: userId,
      email: 'local@localrepl.com',
      name: 'Local User'
    }
  })

  const project = await db.getClient().project.create({
    data: {
      name: validatedData.name,
      description: validatedData.description,
      type: validatedData.type,
      userId,
      settings: validatedData.settings
    },
    include: {
      user: {
        select: { id: true, name: true, email: true }
      }
    }
  })

  // Create default files based on project type
  await createProjectFiles(project.id, validatedData.type, validatedData.settings)
  
  logger.info(`Created project ${project.id}: ${project.name}`)
  
  res.status(201).json({
    success: true,
    data: project,
    message: 'Project created successfully'
  })
}))

// PUT /api/projects/:id - Update project
router.put('/:id', asyncErrorHandler(async (req, res) => {
  const { id } = req.params
  const validatedData = updateProjectSchema.parse(req.body)
  
  const existingProject = await db.getClient().project.findUnique({
    where: { id }
  })

  if (!existingProject) {
    throw createError('Project not found', 404)
  }

  const project = await db.getClient().project.update({
    where: { id },
    data: {
      ...validatedData,
      updatedAt: new Date()
    },
    include: {
      user: {
        select: { id: true, name: true, email: true }
      }
    }
  })

  logger.info(`Updated project ${id}`)
  
  res.json({
    success: true,
    data: project,
    message: 'Project updated successfully'
  })
}))

// DELETE /api/projects/:id - Delete project
router.delete('/:id', asyncErrorHandler(async (req, res) => {
  const { id } = req.params
  
  const existingProject = await db.getClient().project.findUnique({
    where: { id },
    include: { agentPlans: true }
  })

  if (!existingProject) {
    throw createError('Project not found', 404)
  }

  // Stop any running sandbox
  const sandboxes = docker.getSandboxesByProject(id)
  for (const sandbox of sandboxes) {
    await docker.removeSandbox(sandbox.id)
  }

  // Delete project and related data
  await db.getClient().project.delete({
    where: { id }
  })

  logger.info(`Deleted project ${id}`)
  
  res.json({
    success: true,
    message: 'Project deleted successfully'
  })
}))

// POST /api/projects/:id/run - Run project in sandbox
router.post('/:id/run', asyncErrorHandler(async (req, res) => {
  const { id } = req.params
  
  const project = await db.getClient().project.findUnique({
    where: { id }
  })

  if (!project) {
    throw createError('Project not found', 404)
  }

  const settings = project.settings as any
  
  // Create sandbox configuration
  const sandboxConfig = {
    projectId: id,
    projectName: project.name,
    runtime: settings.runtime,
    cpuLimit: 1024,
    memoryLimit: 2048,
    allowNetwork: true,
    environment: settings.environment || {}
  }

  // Create and start sandbox
  const sandbox = await docker.createSandbox(sandboxConfig)
  
  // Update project status and sandbox info
  await db.getClient().project.update({
    where: { id },
    data: {
      status: 'running',
      sandboxId: sandbox.id,
      port: sandbox.hostPort
    }
  })

  logger.sandbox('run_project', id, sandbox.id)
  
  res.json({
    success: true,
    data: {
      sandbox,
      project: {
        id,
        status: 'running',
        port: sandbox.hostPort
      }
    },
    message: 'Project started successfully'
  })
}))

// POST /api/projects/:id/stop - Stop project
router.post('/:id/stop', asyncErrorHandler(async (req, res) => {
  const { id } = req.params
  
  const project = await db.getClient().project.findUnique({
    where: { id }
  })

  if (!project) {
    throw createError('Project not found', 404)
  }

  if (project.sandboxId) {
    await docker.stopSandbox(project.sandboxId)
  }

  // Update project status
  await db.getClient().project.update({
    where: { id },
    data: {
      status: 'idle',
      sandboxId: null,
      port: null
    }
  })

  logger.sandbox('stop_project', id)
  
  res.json({
    success: true,
    message: 'Project stopped successfully'
  })
}))

// Helper function to create default project files
async function createProjectFiles(projectId: string, type: string, settings: any): Promise<void> {
  const files: any[] = []
  
  // Create package.json for Node.js projects
  if (settings.runtime === 'node') {
    files.push({
      name: 'package.json',
      path: '/package.json',
      content: JSON.stringify({
        name: projectId,
        version: '1.0.0',
        description: 'Generated by LocalRepl',
        main: 'index.js',
        scripts: {
          start: settings.runCommand,
          build: settings.buildCommand,
          dev: 'nodemon index.js'
        },
        dependencies: {},
        devDependencies: {}
      }, null, 2),
      language: 'json',
      size: 100
    })

    // Create main file
    const mainFileExt = settings.framework === 'react' ? 'jsx' : 'js'
    files.push({
      name: `index.${mainFileExt}`,
      path: `/index.${mainFileExt}`,
      content: `console.log('Hello from ${projectId}!')\n\n// Generated by LocalRepl`,
      language: settings.framework === 'react' ? 'jsx' : 'javascript',
      size: 50
    })
  }

  // Create README
  files.push({
    name: 'README.md',
    path: '/README.md',
    content: `# ${projectId}\n\nGenerated by LocalRepl AI Development Environment.\n\n## Setup\n\n1. Install dependencies\n2. Run the project\n\n## Commands\n\n- Start: ${settings.runCommand}\n- Build: ${settings.buildCommand}\n`,
    language: 'markdown',
    size: 200
  })

  // Save files to database
  for (const file of files) {
    await db.getClient().projectFile.create({
      data: {
        ...file,
        projectId
      }
    })
  }
}

export default router