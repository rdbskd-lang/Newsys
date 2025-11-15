import axios from 'axios'
import { Logger } from './logger'

export interface AIProvider {
  name: string
  available: boolean
  models: string[]
  maxTokens: number
  cost?: string
}

export interface AICompletionRequest {
  provider: string
  model: string
  prompt: string
  systemPrompt?: string
  maxTokens?: number
  temperature?: number
  topP?: number
  frequencyPenalty?: number
  presencePenalty?: number
  stop?: string[]
}

export interface AICompletionResponse {
  success: boolean
  provider: string
  model: string
  content: string
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
  cost?: number
  duration: number
  error?: string
}

export class AIService {
  private logger: Logger
  private providers: Map<string, any> = new Map()
  private rateLimits: Map<string, { requests: number; resetTime: number }> = new Map()

  constructor() {
    this.logger = new Logger('AIService')
    this.initializeProviders()
  }

  private initializeProviders(): void {
    // Initialize providers
    this.providers.set('openai', new OpenAIProvider())
    this.providers.set('gemini', new GeminiProvider())
    this.providers.set('cohere', new CohereProvider())
  }

  async testConnection(): Promise<void> {
    const providers = Array.from(this.providers.keys())
    this.logger.info(`Initializing AI service with providers: ${providers.join(', ')}`)

    // Test each provider
    for (const [name, provider] of this.providers) {
      try {
        const available = await provider.testConnection()
        if (available) {
          this.logger.info(`✅ ${name} provider is available`)
        } else {
          this.logger.warn(`⚠️ ${name} provider is not configured`)
        }
      } catch (error) {
        this.logger.error(`❌ ${name} provider test failed:`, error)
      }
    }
  }

  async getProviders(): Promise<AIProvider[]> {
    const providers: AIProvider[] = []

    for (const [name, provider] of this.providers) {
      try {
        const available = await provider.testConnection()
        providers.push({
          name,
          available,
          models: provider.getModels(),
          maxTokens: provider.getMaxTokens(),
          cost: provider.getCostEstimate()
        })
      } catch (error) {
        providers.push({
          name,
          available: false,
          models: [],
          maxTokens: 0
        })
      }
    }

    return providers
  }

  async complete(request: AICompletionRequest): Promise<AICompletionResponse> {
    const startTime = Date.now()
    const provider = this.providers.get(request.provider)

    if (!provider) {
      return {
        success: false,
        provider: request.provider,
        model: request.model,
        content: '',
        duration: Date.now() - startTime,
        error: `Provider ${request.provider} not found`
      }
    }

    try {
      // Check rate limits
      if (this.isRateLimited(request.provider)) {
        throw new Error(`Rate limit exceeded for ${request.provider}`)
      }

      this.updateRateLimit(request.provider)

      const response = await provider.complete(request)
      const duration = Date.now() - startTime

      // Log completion
      this.logger.ai(request.provider, request.model, response.usage?.totalTokens || 0, duration)

      return {
        ...response,
        success: true,
        provider: request.provider,
        model: request.model,
        duration
      }

    } catch (error: any) {
      this.logger.error(`AI completion failed for ${request.provider}:`, error)
      
      return {
        success: false,
        provider: request.provider,
        model: request.model,
        content: '',
        duration: Date.now() - startTime,
        error: error.message
      }
    }
  }

  async completeWithFallback(requests: AICompletionRequest[], priority?: string[]): Promise<AICompletionResponse> {
    const sortedRequests = priority 
      ? requests.sort((a, b) => priority.indexOf(a.provider) - priority.indexOf(b.provider))
      : requests

    for (const request of sortedRequests) {
      try {
        const response = await this.complete(request)
        if (response.success) {
          return response
        }
      } catch (error) {
        continue
      }
    }

    // All providers failed
    return {
      success: false,
      provider: 'none',
      model: 'none',
      content: '',
      duration: 0,
      error: 'All AI providers failed'
    }
  }

  private isRateLimited(provider: string): boolean {
    const limit = this.rateLimits.get(provider)
    if (!limit) return false

    const now = Date.now()
    if (now > limit.resetTime) {
      this.rateLimits.delete(provider)
      return false
    }

    return limit.requests >= 60 // 60 requests per minute default
  }

  private updateRateLimit(provider: string): void {
    const now = Date.now()
    const limit = this.rateLimits.get(provider)

    if (!limit || now > limit.resetTime) {
      this.rateLimits.set(provider, {
        requests: 1,
        resetTime: now + 60000 // Reset after 1 minute
      })
    } else {
      limit.requests++
    }
  }
}

// Base provider interface
abstract class BaseAIProvider {
  protected apiKey: string
  protected baseURL: string

  constructor(apiKey: string, baseURL: string) {
    this.apiKey = apiKey
    this.baseURL = baseURL
  }

  abstract testConnection(): Promise<boolean>
  abstract complete(request: AICompletionRequest): Promise<AICompletionResponse>
  abstract getModels(): string[]
  abstract getMaxTokens(): number
  abstract getCostEstimate(): string
}

// OpenAI Provider
class OpenAIProvider extends BaseAIProvider {
  constructor() {
    super(process.env.OPENAI_API_KEY || '', 'https://api.openai.com/v1')
  }

  async testConnection(): Promise<boolean> {
    if (!this.apiKey) return false
    
    try {
      const response = await axios.get(`${this.baseURL}/models`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 5000
      })
      return response.status === 200
    } catch {
      return false
    }
  }

  async complete(request: AICompletionRequest): Promise<AICompletionResponse> {
    const messages = []
    
    if (request.systemPrompt) {
      messages.push({ role: 'system', content: request.systemPrompt })
    }
    
    messages.push({ role: 'user', content: request.prompt })

    const response = await axios.post(`${this.baseURL}/chat/completions`, {
      model: request.model,
      messages,
      max_tokens: request.maxTokens || 2048,
      temperature: request.temperature || 0.7,
      top_p: request.topP || 1,
      frequency_penalty: request.frequencyPenalty || 0,
      presence_penalty: request.presencePenalty || 0,
      stop: request.stop
    }, {
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    })

    const data = response.data
    return {
      provider: 'openai',
      model: request.model,
      content: data.choices[0]?.message?.content || '',
      usage: {
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: data.usage?.completion_tokens || 0,
        totalTokens: data.usage?.total_tokens || 0
      }
    }
  }

  getModels(): string[] {
    return ['gpt-4', 'gpt-4-turbo-preview', 'gpt-3.5-turbo']
  }

  getMaxTokens(): number {
    return 4096
  }

  getCostEstimate(): string {
    return 'GPT-4: $0.03/1K tokens, GPT-3.5: $0.002/1K tokens'
  }
}

// Gemini Provider
class GeminiProvider extends BaseAIProvider {
  constructor() {
    super(process.env.GEMINI_API_KEY || '', 'https://generativelanguage.googleapis.com/v1')
  }

  async testConnection(): Promise<boolean> {
    if (!this.apiKey) return false
    
    try {
      const response = await axios.get(`${this.baseURL}/models?key=${this.apiKey}`, {
        timeout: 5000
      })
      return response.status === 200
    } catch {
      return false
    }
  }

  async complete(request: AICompletionRequest): Promise<AICompletionResponse> {
    const response = await axios.post(`${this.baseURL}/models/${request.model}:generateContent?key=${this.apiKey}`, {
      contents: [{
        parts: [{ text: request.prompt }]
      }],
      generationConfig: {
        maxOutputTokens: request.maxTokens || 2048,
        temperature: request.temperature || 0.7,
        topP: request.topP || 0.8
      }
    }, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 30000
    })

    const data = response.data
    return {
      provider: 'gemini',
      model: request.model,
      content: data.candidates[0]?.content?.parts[0]?.text || '',
      usage: {
        promptTokens: 0, // Gemini doesn't provide token usage in free tier
        completionTokens: 0,
        totalTokens: 0
      }
    }
  }

  getModels(): string[] {
    return ['gemini-pro', 'gemini-pro-vision']
  }

  getMaxTokens(): number {
    return 2048
  }

  getCostEstimate(): string {
    return 'Gemini Pro: Free tier available, then $0.0005/1K characters'
  }
}

// Cohere Provider
class CohereProvider extends BaseAIProvider {
  constructor() {
    super(process.env.COHERE_API_KEY || '', 'https://api.cohere.ai/v1')
  }

  async testConnection(): Promise<boolean> {
    if (!this.apiKey) return false
    
    try {
      const response = await axios.get(`${this.baseURL}/models`, {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Cohere-Version': '2022-12-06'
        },
        timeout: 5000
      })
      return response.status === 200
    } catch {
      return false
    }
  }

  async complete(request: AICompletionRequest): Promise<AICompletionResponse> {
    const response = await axios.post(`${this.baseURL}/generate`, {
      model: request.model,
      prompt: request.prompt,
      max_tokens: request.maxTokens || 2048,
      temperature: request.temperature || 0.7,
      k: 0,
      p: request.topP || 0.75,
      frequency_penalty: request.frequencyPenalty || 0,
      presence_penalty: request.presencePenalty || 0,
      stop_sequences: request.stop
    }, {
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'Cohere-Version': '2022-12-06'
      },
      timeout: 30000
    })

    const data = response.data
    return {
      provider: 'cohere',
      model: request.model,
      content: data.generations[0]?.text || '',
      usage: {
        promptTokens: data.meta?.billed_units?.input_tokens || 0,
        completionTokens: data.meta?.billed_units?.output_tokens || 0,
        totalTokens: (data.meta?.billed_units?.input_tokens || 0) + (data.meta?.billed_units?.output_tokens || 0)
      }
    }
  }

  getModels(): string[] {
    return ['command', 'command-light', 'command-medium']
  }

  getMaxTokens(): number {
    return 4096
  }

  getCostEstimate(): string {
    return 'Command: $0.0015/1K tokens'
  }
}