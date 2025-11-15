import { Socket } from 'socket.io'
import { Server as SocketIOServer } from 'socket.io'
import { Logger } from '../services/logger'

interface SocketData {
  userId?: string
  projectId?: string
  clientType: 'frontend' | 'agent' | 'sandbox'
}

export function handleSocketConnection(socket: Socket, io: SocketIOServer): void {
  const logger = new Logger('WebSocket')

  logger.websocket('connection', socket.id, { userAgent: socket.handshake.headers['user-agent'] })

  // Join project room
  socket.on('join-project', (projectId: string) => {
    socket.join(`project:${projectId}`)
    logger.websocket('join_project', socket.id, { projectId })
  })

  // Leave project room
  socket.on('leave-project', (projectId: string) => {
    socket.leave(`project:${projectId}`)
    logger.websocket('leave_project', socket.id, { projectId })
  })

  // Agent commands
  socket.on('agent-command', async (data) => {
    try {
      const { projectId, command, payload } = data
      
      logger.websocket('agent_command', socket.id, { projectId, command, payload })
      
      // Broadcast to other clients in the project
      socket.to(`project:${projectId}`).emit('agent-progress', {
        command,
        payload,
        timestamp: new Date().toISOString()
      })

      // Handle specific commands
      switch (command) {
        case 'start-building':
          io.to(`project:${projectId}`).emit('agent-status', {
            status: 'running',
            mode: payload?.mode || 'build'
          })
          break
          
        case 'step-completed':
          io.to(`project:${projectId}`).emit('agent-step', {
            stepId: payload.stepId,
            status: 'completed',
            result: payload.result,
            timestamp: new Date().toISOString()
          })
          break
          
        case 'step-failed':
          io.to(`project:${projectId}`).emit('agent-step', {
            stepId: payload.stepId,
            status: 'failed',
            error: payload.error,
            timestamp: new Date().toISOString()
          })
          break
          
        case 'artifacts-generated':
          io.to(`project:${projectId}`).emit('agent-artifacts', {
            artifacts: payload.artifacts,
            timestamp: new Date().toISOString()
          })
          break
          
        case 'plan-completed':
          io.to(`project:${projectId}`).emit('agent-status', {
            status: 'completed',
            result: payload.result,
            timestamp: new Date().toISOString()
          })
          break
      }
      
    } catch (error) {
      logger.error('Agent command error:', error)
      socket.emit('error', { message: 'Agent command failed' })
    }
  })

  // Sandbox events
  socket.on('sandbox-event', async (data) => {
    try {
      const { projectId, event, payload } = data
      
      logger.websocket('sandbox_event', socket.id, { projectId, event, payload })
      
      // Broadcast sandbox events to project room
      socket.to(`project:${projectId}`).emit('sandbox-update', {
        event,
        payload,
        timestamp: new Date().toISOString()
      })

      // Handle specific sandbox events
      switch (event) {
        case 'container-started':
          io.to(`project:${projectId}`).emit('sandbox-status', {
            status: 'running',
            containerId: payload.containerId,
            port: payload.port
          })
          break
          
        case 'container-stopped':
          io.to(`project:${projectId}`).emit('sandbox-status', {
            status: 'stopped',
            containerId: payload.containerId
          })
          break
          
        case 'command-output':
          io.to(`project:${projectId}`).emit('command-output', {
            type: payload.type, // 'stdout' | 'stderr'
            content: payload.content,
            timestamp: new Date().toISOString()
          })
          break
          
        case 'preview-ready':
          io.to(`project:${projectId}`).emit('preview-ready', {
            url: payload.url,
            port: payload.port
          })
          break
      }
      
    } catch (error) {
      logger.error('Sandbox event error:', error)
      socket.emit('error', { message: 'Sandbox event failed' })
    }
  })

  // File system events
  socket.on('file-event', async (data) => {
    try {
      const { projectId, event, payload } = data
      
      logger.websocket('file_event', socket.id, { projectId, event, payload })
      
      // Broadcast file events to project room
      socket.to(`project:${projectId}`).emit('file-update', {
        event,
        file: payload.file,
        timestamp: new Date().toISOString()
      })

      // Handle specific file events
      switch (event) {
        case 'file-created':
        case 'file-updated':
          io.to(`project:${projectId}`).emit('file-changed', {
            path: payload.file.path,
            content: payload.file.content,
            timestamp: new Date().toISOString()
          })
          break
          
        case 'file-deleted':
          io.to(`project:${projectId}`).emit('file-deleted', {
            path: payload.filePath,
            timestamp: new Date().toISOString()
          })
          break
      }
      
    } catch (error) {
      logger.error('File event error:', error)
      socket.emit('error', { message: 'File event failed' })
    }
  })

  // Console streaming
  socket.on('console-stream', async (data) => {
    try {
      const { projectId, type, content, source } = data
      
      logger.websocket('console_stream', socket.id, { projectId, type, source })
      
      // Broadcast console output to project room
      socket.to(`project:${projectId}`).emit('console-output', {
        type,
        content,
        source,
        timestamp: new Date().toISOString()
      })
      
    } catch (error) {
      logger.error('Console stream error:', error)
    }
  })

  // Project status updates
  socket.on('project-status', async (data) => {
    try {
      const { projectId, status, metadata } = data
      
      logger.websocket('project_status', socket.id, { projectId, status })
      
      // Broadcast project status to project room
      socket.to(`project:${projectId}`).emit('project-update', {
        status,
        metadata,
        timestamp: new Date().toISOString()
      })
      
    } catch (error) {
      logger.error('Project status error:', error)
    }
  })

  // Error events
  socket.on('error', (error) => {
    logger.websocket('client_error', socket.id, { error })
  })

  // Disconnect
  socket.on('disconnect', (reason) => {
    logger.websocket('disconnect', socket.id, { reason })
  })

  // Send welcome message
  socket.emit('connected', {
    socketId: socket.id,
    timestamp: new Date().toISOString(),
    message: 'Connected to LocalRepl WebSocket server'
  })
}