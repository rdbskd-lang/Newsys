import express from 'express'
import { z } from 'zod'
import { asyncErrorHandler, createError } from '../middleware/errorHandler'
import { DatabaseService } from '../services/database'
import { Logger } from '../services/logger'

const router = express.Router()
const logger = new Logger('FilesAPI')
const db = new DatabaseService()

// Validation schemas
const createFileSchema = z.object({
  name: z.string().min(1).max(255),
  path: z.string().min(1),
  content: z.string().default(''),
  language: z.string().optional(),
  isDirectory: z.boolean().default(false)
})

const updateFileSchema = z.object({
  content: z.string(),
  language: z.string().optional()
})

// GET /api/projects/:projectId/files - Get project files tree
router.get('/projects/:projectId/files', asyncErrorHandler(async (req, res) => {
  const { projectId } = req.params
  
  // Check if project exists
  const project = await db.getClient().project.findUnique({
    where: { id: projectId }
  })

  if (!project) {
    throw createError('Project not found', 404)
  }

  const files = await db.getClient().projectFile.findMany({
    where: { projectId },
    orderBy: [
      { isDirectory: 'desc' },
      { name: 'asc' }
    ]
  })

  // Build tree structure
  const fileTree = buildFileTree(files)

  logger.info(`Retrieved files for project ${projectId}: ${files.length} files`)
  
  res.json({
    success: true,
    data: fileTree,
    count: files.length
  })
}))

// POST /api/projects/:projectId/files - Create or update file
router.post('/projects/:projectId/files', asyncErrorHandler(async (req, res) => {
  const { projectId } = req.params
  const { name, path, content, language, isDirectory } = createFileSchema.parse(req.body)
  
  // Check if project exists
  const project = await db.getClient().project.findUnique({
    where: { id: projectId }
  })

  if (!project) {
    throw createError('Project not found', 404)
  }

  // Check if file already exists
  const existingFile = await db.getClient().projectFile.findUnique({
    where: { path: `/${path}` }
  })

  let file
  if (existingFile) {
    // Update existing file
    file = await db.getClient().projectFile.update({
      where: { id: existingFile.id },
      data: {
        content,
        language,
        size: content.length,
        updatedAt: new Date()
      }
    })
  } else {
    // Create new file
    file = await db.getClient().projectFile.create({
      data: {
        name,
        path: `/${path}`,
        content,
        language,
        isDirectory,
        size: content.length,
        projectId
      }
    })
  }

  logger.info(`File ${existingFile ? 'updated' : 'created'}: ${file.path}`)
  
  res.status(existingFile ? 200 : 201).json({
    success: true,
    data: file,
    message: `File ${existingFile ? 'updated' : 'created'} successfully`
  })
}))

// PUT /api/projects/:projectId/files/:fileId - Update file
router.put('/projects/:projectId/files/:fileId', asyncErrorHandler(async (req, res) => {
  const { projectId, fileId } = req.params
  const { content, language } = updateFileSchema.parse(req.body)
  
  // Check if project exists
  const project = await db.getClient().project.findUnique({
    where: { id: projectId }
  })

  if (!project) {
    throw createError('Project not found', 404)
  }

  // Check if file exists
  const existingFile = await db.getClient().projectFile.findUnique({
    where: { id: fileId }
  })

  if (!existingFile) {
    throw createError('File not found', 404)
  }

  // Update file
  const file = await db.getClient().projectFile.update({
    where: { id: fileId },
    data: {
      content,
      language,
      size: content.length,
      updatedAt: new Date()
    }
  })

  logger.info(`File updated: ${file.path}`)
  
  res.json({
    success: true,
    data: file,
    message: 'File updated successfully'
  })
}))

// DELETE /api/projects/:projectId/files/:fileId - Delete file
router.delete('/projects/:projectId/files/:fileId', asyncErrorHandler(async (req, res) => {
  const { projectId, fileId } = req.params
  
  // Check if project exists
  const project = await db.getClient().project.findUnique({
    where: { id: projectId }
  })

  if (!project) {
    throw createError('Project not found', 404)
  }

  // Check if file exists
  const file = await db.getClient().projectFile.findUnique({
    where: { id: fileId }
  })

  if (!file) {
    throw createError('File not found', 404)
  }

  // Delete file
  await db.getClient().projectFile.delete({
    where: { id: fileId }
  })

  logger.info(`File deleted: ${file.path}`)
  
  res.json({
    success: true,
    message: 'File deleted successfully'
  })
}))

// GET /api/projects/:projectId/files/:fileId - Get specific file
router.get('/projects/:projectId/files/:fileId', asyncErrorHandler(async (req, res) => {
  const { projectId, fileId } = req.params
  
  const file = await db.getClient().projectFile.findFirst({
    where: {
      id: fileId,
      projectId
    }
  })

  if (!file) {
    throw createError('File not found', 404)
  }

  res.json({
    success: true,
    data: file
  })
}))

// POST /api/projects/:projectId/files/bulk - Bulk operations on files
router.post('/projects/:projectId/files/bulk', asyncErrorHandler(async (req, res) => {
  const { projectId } = req.params
  const { operations } = req.body
  
  if (!Array.isArray(operations)) {
    throw createError('Operations array is required', 400)
  }

  if (operations.length > 50) {
    throw createError('Maximum 50 operations per request', 400)
  }
  
  // Check if project exists
  const project = await db.getClient().project.findUnique({
    where: { id: projectId }
  })

  if (!project) {
    throw createError('Project not found', 404)
  }

  const results = []
  
  for (const operation of operations) {
    try {
      switch (operation.type) {
        case 'create':
        case 'update':
          const fileData = createFileSchema.parse({
            name: operation.name,
            path: operation.path,
            content: operation.content || '',
            language: operation.language,
            isDirectory: operation.isDirectory || false
          })
          
          const existingFile = await db.getClient().projectFile.findUnique({
            where: { path: `/${fileData.path}` }
          })

          if (existingFile) {
            const updatedFile = await db.getClient().projectFile.update({
              where: { id: existingFile.id },
              data: {
                content: fileData.content,
                language: fileData.language,
                size: fileData.content.length,
                updatedAt: new Date()
              }
            })
            results.push({ operation: operation.type, fileId: existingFile.id, success: true, data: updatedFile })
          } else {
            const newFile = await db.getClient().projectFile.create({
              data: {
                ...fileData,
                path: `/${fileData.path}`,
                projectId
              }
            })
            results.push({ operation: operation.type, fileId: newFile.id, success: true, data: newFile })
          }
          break
          
        case 'delete':
          const file = await db.getClient().projectFile.findFirst({
            where: {
              path: `/${operation.path}`,
              projectId
            }
          })
          
          if (file) {
            await db.getClient().projectFile.delete({
              where: { id: file.id }
            })
            results.push({ operation: operation.type, fileId: file.id, success: true })
          } else {
            results.push({ operation: operation.type, path: operation.path, success: false, error: 'File not found' })
          }
          break
          
        default:
          results.push({ operation: operation.type, success: false, error: 'Unknown operation type' })
      }
    } catch (error: any) {
      results.push({ 
        operation: operation.type, 
        path: operation.path, 
        success: false, 
        error: error.message 
      })
    }
  }

  const successCount = results.filter(r => r.success).length
  
  logger.info(`Bulk file operations for project ${projectId}: ${successCount}/${operations.length} successful`)
  
  res.json({
    success: true,
    data: {
      results,
      summary: {
        total: operations.length,
        successful: successCount,
        failed: operations.length - successCount
      }
    }
  })
}))

// POST /api/projects/:projectId/files/tree - Build file tree from paths
router.post('/projects/:projectId/files/tree', asyncErrorHandler(async (req, res) => {
  const { projectId } = req.params
  const { paths } = req.body
  
  if (!Array.isArray(paths)) {
    throw createError('Paths array is required', 400)
  }
  
  // Check if project exists
  const project = await db.getClient().project.findUnique({
    where: { id: projectId }
  })

  if (!project) {
    throw createError('Project not found', 404)
  }

  // Create directories for each path
  const directoryPaths = new Set<string>()
  
  for (const path of paths) {
    const parts = path.split('/').filter(part => part)
    for (let i = 1; i <= parts.length; i++) {
      directoryPaths.add('/' + parts.slice(0, i).join('/'))
    }
  }

  // Create directories
  for (const dirPath of directoryPaths) {
    const dirName = dirPath.split('/').pop() || ''
    
    if (dirName) {
      const existingFile = await db.getClient().projectFile.findUnique({
        where: { path: dirPath }
      })
      
      if (!existingFile) {
        await db.getClient().projectFile.create({
          data: {
            name: dirName,
            path: dirPath,
            content: '',
            isDirectory: true,
            size: 0,
            projectId
          }
        })
      }
    }
  }

  // Get all files for the project
  const files = await db.getClient().projectFile.findMany({
    where: { projectId },
    orderBy: [
      { isDirectory: 'desc' },
      { name: 'asc' }
    ]
  })

  // Build tree structure
  const fileTree = buildFileTree(files)

  logger.info(`Created file tree for project ${projectId}: ${directoryPaths.size} directories`)
  
  res.json({
    success: true,
    data: fileTree,
    createdDirectories: Array.from(directoryPaths)
  })
}))

// Helper function to build file tree
function buildFileTree(files: any[]): any[] {
  const tree: any[] = []
  const fileMap = new Map<string, any>()
  
  // Build map of all files
  files.forEach(file => {
    fileMap.set(file.path, {
      ...file,
      children: []
    })
  })
  
  // Build tree structure
  files.forEach(file => {
    const node = fileMap.get(file.path)
    const parentPath = file.path.substring(0, file.path.lastIndexOf('/')) || '/'
    
    if (parentPath === '/' || parentPath === '') {
      tree.push(node)
    } else {
      const parent = fileMap.get(parentPath)
      if (parent && parent.isDirectory) {
        parent.children.push(node)
      }
    }
  })
  
  return tree
}

export default router