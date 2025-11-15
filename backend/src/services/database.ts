import { PrismaClient } from '@prisma/client'

export class DatabaseService {
  private prisma: PrismaClient
  private connected: boolean = false

  constructor() {
    this.prisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error']
    })
  }

  async connect(): Promise<void> {
    try {
      await this.prisma.$connect()
      this.connected = true
      console.log('✅ Database connected successfully')
    } catch (error) {
      console.error('❌ Database connection failed:', error)
      throw error
    }
  }

  async disconnect(): Promise<void> {
    if (this.connected) {
      await this.prisma.$disconnect()
      this.connected = false
      console.log('🔌 Database disconnected')
    }
  }

  getClient(): PrismaClient {
    return this.prisma
  }

  isConnected(): boolean {
    return this.connected
  }

  // Health check
  async healthCheck(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`
      return true
    } catch (error) {
      console.error('Database health check failed:', error)
      return false
    }
  }
}