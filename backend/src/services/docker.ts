import Docker from 'dockerode'
import { Logger } from './logger'

export interface SandboxConfig {
  projectId: string
  projectName: string
  runtime: 'node' | 'python' | 'go' | 'java'
  cpuLimit: number
  memoryLimit: number
  allowNetwork: boolean
  workingDirectory?: string
  environment?: Record<string, string>
}

export interface SandboxContainer {
  id: string
  projectId: string
  containerId: string
  status: 'creating' | 'running' | 'stopped' | 'error'
  port?: number
  hostPort?: number
  createdAt: Date
  config: SandboxConfig
}

export class DockerService {
  private docker: Docker
  private logger: Logger
  private containers: Map<string, SandboxContainer> = new Map()
  private usedPorts: Set<number> = new Set()

  constructor() {
    this.docker = new Docker()
    this.logger = new Logger('DockerService')
  }

  async testConnection(): Promise<void> {
    try {
      await this.docker.ping()
      this.logger.info('Docker connection test successful')
    } catch (error) {
      this.logger.error('Docker connection test failed:', error)
      throw new Error('Docker service is not available')
    }
  }

  async createSandbox(config: SandboxConfig): Promise<SandboxContainer> {
    try {
      this.logger.sandbox('create', config.projectId)

      // Get next available port
      const port = await this.getNextAvailablePort(config.projectId)
      
      // Build container configuration
      const containerConfig = await this.buildContainerConfig(config, port)

      // Create container
      const container = await this.docker.createContainer(containerConfig)
      
      // Start container
      await container.start()

      const sandboxContainer: SandboxContainer = {
        id: `${config.projectId}-${Date.now()}`,
        projectId: config.projectId,
        containerId: container.id,
        status: 'running',
        port: config.workingDirectory ? undefined : port,
        hostPort: port,
        createdAt: new Date(),
        config
      }

      this.containers.set(sandboxContainer.id, sandboxContainer)
      this.usedPorts.add(port)

      this.logger.sandbox('created', config.projectId, sandboxContainer.id, {
        port,
        runtime: config.runtime
      })

      return sandboxContainer

    } catch (error) {
      this.logger.sandbox('create_failed', config.projectId, undefined, { error })
      throw new Error(`Failed to create sandbox: ${error}`)
    }
  }

  async executeCommand(sandboxId: string, command: string, workingDirectory?: string): Promise<{ stdout: string; stderr: string; exitCode: number }> {
    const container = this.containers.get(sandboxId)
    if (!container) {
      throw new Error(`Sandbox ${sandboxId} not found`)
    }

    try {
      this.logger.sandbox('execute', container.projectId, sandboxId, { command, workingDirectory })

      const dockerContainer = this.docker.getContainer(container.containerId)
      
      const exec = await dockerContainer.exec({
        Cmd: ['/bin/bash', '-c', command],
        AttachStdout: true,
        AttachStderr: true,
        WorkingDir: workingDirectory || `/workspace/projects/${container.projectId}`
      })

      const stream = await exec.start({ hijack: true, stdin: false })
      
      let stdout = ''
      let stderr = ''

      return new Promise((resolve, reject) => {
        stream.on('data', (chunk: Buffer) => {
          stdout += chunk.toString()
        })

        stream.on('error', (error: Error) => {
          stderr += error.message
          reject(error)
        })

        stream.on('end', async () => {
          try {
            const inspect = await exec.inspect()
            resolve({
              stdout,
              stderr,
              exitCode: inspect.ExitCode || 0
            })
          } catch (error) {
            reject(error)
          }
        })
      })

    } catch (error) {
      this.logger.sandbox('execute_failed', container.projectId, sandboxId, { error })
      throw error
    }
  }

  async getLogs(sandboxId: string, tail: number = 1000): Promise<string> {
    const container = this.containers.get(sandboxId)
    if (!container) {
      throw new Error(`Sandbox ${sandboxId} not found`)
    }

    try {
      const dockerContainer = this.docker.getContainer(container.containerId)
      const stream = await dockerContainer.logs({
        follow: false,
        stdout: true,
        stderr: true,
        tail
      })

      return stream.toString()

    } catch (error) {
      this.logger.error(`Failed to get logs for sandbox ${sandboxId}:`, error)
      throw error
    }
  }

  async stopSandbox(sandboxId: string): Promise<void> {
    const container = this.containers.get(sandboxId)
    if (!container) {
      throw new Error(`Sandbox ${sandboxId} not found`)
    }

    try {
      this.logger.sandbox('stop', container.projectId, sandboxId)

      const dockerContainer = this.docker.getContainer(container.containerId)
      
      // Stop container gracefully with timeout
      await dockerContainer.stop({ t: 10 })

      // Update status
      container.status = 'stopped'
      
      // Free port
      if (container.hostPort) {
        this.usedPorts.delete(container.hostPort)
      }

      this.logger.sandbox('stopped', container.projectId, sandboxId)

    } catch (error) {
      this.logger.sandbox('stop_failed', container.projectId, sandboxId, { error })
      throw error
    }
  }

  async removeSandbox(sandboxId: string): Promise<void> {
    const container = this.containers.get(sandboxId)
    if (!container) {
      throw new Error(`Sandbox ${sandboxId} not found`)
    }

    try {
      this.logger.sandbox('remove', container.projectId, sandboxId)

      // Stop container first
      await this.stopSandbox(sandboxId)

      // Remove container
      const dockerContainer = this.docker.getContainer(container.containerId)
      await dockerContainer.remove()

      // Remove from tracking
      this.containers.delete(sandboxId)

      this.logger.sandbox('removed', container.projectId, sandboxId)

    } catch (error) {
      this.logger.sandbox('remove_failed', container.projectId, sandboxId, { error })
      throw error
    }
  }

  async getContainerStats(sandboxId: string): Promise<any> {
    const container = this.containers.get(sandboxId)
    if (!container) {
      throw new Error(`Sandbox ${sandboxId} not found`)
    }

    try {
      const dockerContainer = this.docker.getContainer(container.containerId)
      const stats = await dockerContainer.stats({ stream: false })
      
      return {
        cpuUsage: this.calculateCpuPercent(stats),
        memoryUsage: stats.memory_stats.usage,
        memoryLimit: stats.memory_stats.limit,
        networkRx: stats.networks?.eth0?.rx_bytes || 0,
        networkTx: stats.networks?.eth0?.tx_bytes || 0,
        timestamp: new Date()
      }

    } catch (error) {
      this.logger.error(`Failed to get stats for sandbox ${sandboxId}:`, error)
      throw error
    }
  }

  async cleanup(): Promise<void> {
    this.logger.info('Starting Docker service cleanup')

    // Stop all running containers
    const stopPromises = Array.from(this.containers.values())
      .filter(c => c.status === 'running')
      .map(c => this.stopSandbox(c.id))

    await Promise.allSettled(stopPromises)

    // Clear tracking
    this.containers.clear()
    this.usedPorts.clear()

    this.logger.info('Docker service cleanup completed')
  }

  private async buildContainerConfig(config: SandboxConfig, port: number): Promise<any> {
    const basePath = process.env.PROJECTS_ROOT || './projects'
    
    const mounts = [
      {
        Type: 'bind',
        Source: `${basePath}/${config.projectId}`,
        Target: `/workspace/projects/${config.projectId}`,
        ReadOnly: false
      }
    ]

    // Set environment variables
    const environment = {
      ...config.environment,
      PORT: port.toString(),
      PROJECT_ID: config.projectId,
      PROJECT_NAME: config.projectName
    }

    // Build image based on runtime
    const image = this.getRuntimeImage(config.runtime)
    
    const exposedPorts = config.allowNetwork ? {
      [`${port}/tcp`]: {}
    } : {}

    return {
      Image: image,
      Tty: false,
      OpenStdin: false,
      StdinOnce: false,
      HostConfig: {
        Binds: mounts.map(m => `${m.Source}:${m.Target}`),
        Memory: config.memoryLimit * 1024 * 1024, // Convert MB to bytes
        CpuShares: config.cpuLimit,
        NetworkMode: config.allowNetwork ? 'bridge' : 'none',
        PortBindings: config.allowNetwork ? {
          [`${port}/tcp`]: [{ HostPort: port.toString() }]
        } : undefined
      },
      ExposedPorts: exposedPorts,
      Env: Object.entries(environment).map(([key, value]) => `${key}=${value}`),
      WorkingDir: `/workspace/projects/${config.projectId}`
    }
  }

  private getRuntimeImage(runtime: string): string {
    const images = {
      node: 'node:18-alpine',
      python: 'python:3.11-alpine',
      go: 'golang:1.21-alpine',
      java: 'openjdk:17-alpine'
    }
    
    return images[runtime as keyof typeof images] || 'node:18-alpine'
  }

  private calculateCpuPercent(stats: any): number {
    const cpuDelta = stats.cpu_stats.cpu_usage.total_usage - stats.precpu_stats.cpu_usage.total_usage
    const systemDelta = stats.cpu_stats.system_cpu_usage - stats.precpu_stats.system_cpu_usage
    const cpuCount = stats.cpu_stats.online_cpus

    if (systemDelta > 0 && cpuDelta > 0) {
      return (cpuDelta / systemDelta) * cpuCount * 100.0
    }
    
    return 0
  }

  private async getNextAvailablePort(projectId: string): Promise<number> {
    const basePort = parseInt(process.env.PROJECT_PORT_BASE || '3000')
    
    for (let port = basePort; port < basePort + 1000; port++) {
      if (!this.usedPorts.has(port)) {
        return port
      }
    }
    
    throw new Error('No available ports')
  }

  // Public getters
  getSandbox(sandboxId: string): SandboxContainer | undefined {
    return this.containers.get(sandboxId)
  }

  getAllSandboxes(): SandboxContainer[] {
    return Array.from(this.containers.values())
  }

  getSandboxesByProject(projectId: string): SandboxContainer[] {
    return Array.from(this.containers.values()).filter(c => c.projectId === projectId)
  }
}