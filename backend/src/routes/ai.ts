import express from 'express'
import { z } from 'zod'
import { asyncErrorHandler, createError } from '../middleware/errorHandler'
import { AIService } from '../services/ai'
import { Logger } from '../services/logger'

const router = express.Router()
const logger = new Logger('AIAPI')
const ai = new AIService()

// Validation schemas
const completionRequestSchema = z.object({
  provider: z.string(),
  model: z.string(),
  prompt: z.string().min(1),
  systemPrompt: z.string().optional(),
  maxTokens: z.number().min(1).max(4096).optional(),
  temperature: z.number().min(0).max(2).optional(),
  topP: z.number().min(0).max(1).optional(),
  frequencyPenalty: z.number().min(-2).max(2).optional(),
  presencePenalty: z.number().min(-2).max(2).optional(),
  stop: z.array(z.string()).optional()
})

const fallbackRequestSchema = z.object({
  requests: z.array(completionRequestSchema).min(1),
  priority: z.array(z.string()).optional()
})

// GET /api/ai/providers - List AI providers
router.get('/providers', asyncErrorHandler(async (req, res) => {
  const providers = await ai.getProviders()
  
  logger.info('Retrieved AI providers')
  
  res.json({
    success: true,
    data: providers
  })
}))

// POST /api/ai/completion - Single AI completion
router.post('/completion', asyncErrorHandler(async (req, res) => {
  const request = completionRequestSchema.parse(req.body)
  
  const completion = await ai.complete(request)
  
  res.json({
    success: completion.success,
    data: completion,
    provider: request.provider,
    model: request.model
  })
}))

// POST /api/ai/fallback - AI completion with fallback providers
router.post('/fallback', asyncErrorHandler(async (req, res) => {
  const { requests, priority } = fallbackRequestSchema.parse(req.body)
  
  const completion = await ai.completeWithFallback(requests, priority)
  
  res.json({
    success: completion.success,
    data: completion,
    tried: requests.map(r => r.provider)
  })
}))

// POST /api/ai/test - Test AI provider
router.post('/test', asyncErrorHandler(async (req, res) => {
  const { provider } = req.body
  
  if (!provider) {
    throw createError('Provider is required', 400)
  }
  
  const testRequest = {
    provider,
    model: provider === 'openai' ? 'gpt-3.5-turbo' : 
           provider === 'gemini' ? 'gemini-pro' : 'command',
    prompt: 'Say "test successful" if you can read this.',
    maxTokens: 50,
    temperature: 0
  }
  
  const completion = await ai.complete(testRequest)
  
  const available = completion.success && completion.content.toLowerCase().includes('test successful')
  
  res.json({
    success: true,
    data: {
      provider,
      available,
      testResponse: completion.content,
      duration: completion.duration,
      error: completion.error
    }
  })
}))

// POST /api/ai/code-completion - Specialized code completion
router.post('/code-completion', asyncErrorHandler(async (req, res) => {
  const { 
    provider = 'openai', 
    language = 'javascript', 
    code, 
    context,
    maxSuggestions = 3 
  } = req.body
  
  if (!code) {
    throw createError('Code is required', 400)
  }
  
  const systemPrompt = `You are a ${language} code expert. Provide helpful code completions and suggestions. Focus on:
1. Clean, readable code
2. Best practices
3. Performance considerations
4. Security implications

Respond with concise code suggestions only.`
  
  const userPrompt = `Complete this ${language} code:
\`\`\`${language}
${code}
\`\`\`

Context: ${context || 'No additional context provided'}`
  
  const completion = await ai.complete({
    provider,
    model: provider === 'openai' ? 'gpt-4' : 
           provider === 'gemini' ? 'gemini-pro' : 'command',
    prompt: userPrompt,
    systemPrompt,
    maxTokens: 1000,
    temperature: 0.3
  })
  
  res.json({
    success: completion.success,
    data: {
      provider,
      language,
      suggestions: [completion.content],
      context
    },
    metadata: {
      duration: completion.duration,
      tokens: completion.usage
    }
  })
}))

// POST /api/ai/explain-code - Explain code
router.post('/explain-code', asyncErrorHandler(async (req, res) => {
  const { 
    provider = 'openai', 
    language = 'javascript', 
    code, 
    level = 'intermediate'
  } = req.body
  
  if (!code) {
    throw createError('Code is required', 400)
  }
  
  const systemPrompt = `You are a ${language} code expert. Explain code clearly and concisely.
Target audience level: ${level}
Explain:
1. What the code does
2. How it works
3. Key concepts/patterns used
4. Potential improvements

Keep explanations clear and educational.`
  
  const userPrompt = `Explain this ${language} code:
\`\`\`${language}
${code}
\`\`\``
  
  const completion = await ai.complete({
    provider,
    model: provider === 'openai' ? 'gpt-4' : 
           provider === 'gemini' ? 'gemini-pro' : 'command',
    prompt: userPrompt,
    systemPrompt,
    maxTokens: 1500,
    temperature: 0.2
  })
  
  res.json({
    success: completion.success,
    data: {
      provider,
      language,
      level,
      explanation: completion.content
    },
    metadata: {
      duration: completion.duration,
      tokens: completion.usage
    }
  })
}))

// POST /api/ai/generate-tests - Generate tests for code
router.post('/generate-tests', asyncErrorHandler(async (req, res) => {
  const { 
    provider = 'openai', 
    language = 'javascript', 
    code, 
    testFramework = 'jest'
  } = req.body
  
  if (!code) {
    throw createError('Code is required', 400)
  }
  
  const systemPrompt = `You are a testing expert. Generate comprehensive tests using ${testFramework}.
Include:
1. Unit tests for main functions
2. Edge case tests
3. Error handling tests
4. Proper test descriptions

Write clean, maintainable test code.`
  
  const userPrompt = `Generate tests for this ${language} code using ${testFramework}:
\`\`\`${language}
${code}
\`\`\``
  
  const completion = await ai.complete({
    provider,
    model: provider === 'openai' ? 'gpt-4' : 
           provider === 'gemini' ? 'gemini-pro' : 'command',
    prompt: userPrompt,
    systemPrompt,
    maxTokens: 2000,
    temperature: 0.3
  })
  
  res.json({
    success: completion.success,
    data: {
      provider,
      language,
      testFramework,
      tests: completion.content
    },
    metadata: {
      duration: completion.duration,
      tokens: completion.usage
    }
  })
}))

// POST /api/ai/refactor-code - Refactor code
router.post('/refactor-code', asyncErrorHandler(async (req, res) => {
  const { 
    provider = 'openai', 
    language = 'javascript', 
    code, 
    goals = []
  } = req.body
  
  if (!code) {
    throw createError('Code is required', 400)
  }
  
  const systemPrompt = `You are a code refactoring expert. Improve the given code based on the goals.
Consider:
1. Code readability and maintainability
2. Performance optimization
3. Security best practices
4. Modern language features
5. SOLID principles where applicable

Return the refactored code with a brief explanation of changes.`
  
  const userPrompt = `Refactor this ${language} code:
\`\`\`${language}
${code}
\`\`\`

Refactoring goals: ${goals.join(', ') || 'General improvements'}`
  
  const completion = await ai.complete({
    provider,
    model: provider === 'openai' ? 'gpt-4' : 
           provider === 'gemini' ? 'gemini-pro' : 'command',
    prompt: userPrompt,
    systemPrompt,
    maxTokens: 2500,
    temperature: 0.4
  })
  
  res.json({
    success: completion.success,
    data: {
      provider,
      language,
      refactoredCode: completion.content,
      goals
    },
    metadata: {
      duration: completion.duration,
      tokens: completion.usage
    }
  })
}))

// GET /api/ai/models/:provider - Get models for a provider
router.get('/models/:provider', asyncErrorHandler(async (req, res) => {
  const { provider } = req.params
  
  const providers = await ai.getProviders()
  const targetProvider = providers.find(p => p.name === provider)
  
  if (!targetProvider) {
    throw createError(`Provider ${provider} not found`, 404)
  }
  
  res.json({
    success: true,
    data: {
      provider,
      models: targetProvider.models,
      available: targetProvider.available,
      maxTokens: targetProvider.maxTokens
    }
  })
}))

// POST /api/ai/batch - Batch AI requests
router.post('/batch', asyncErrorHandler(async (req, res) => {
  const { requests } = req.body
  
  if (!Array.isArray(requests) || requests.length === 0) {
    throw createError('Requests array is required', 400)
  }
  
  if (requests.length > 10) {
    throw createError('Maximum 10 requests per batch', 400)
  }
  
  const results = await Promise.allSettled(
    requests.map(async (request: any) => {
      const completion = await ai.complete(request)
      return {
        success: completion.success,
        request,
        result: completion
      }
    })
  )
  
  const response = results.map((result, index) => {
    if (result.status === 'fulfilled') {
      return result.value
    } else {
      return {
        success: false,
        request: requests[index],
        error: result.reason.message
      }
    }
  })
  
  res.json({
    success: true,
    data: response,
    summary: {
      total: requests.length,
      successful: response.filter(r => r.success).length,
      failed: response.filter(r => !r.success).length
    }
  })
}))

export default router