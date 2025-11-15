import express from 'express'
import { Server as SocketIOServer } from 'socket.io-client'
import { createServer } from 'http'
import pino from 'pino'
import { v4 as uuidv4 } from 'uuid'

const logger = pino({ name: 'LocalRepl-Agent' })
const app = express()
const server = createServer(app)
const io = new SocketIOServer('http://localhost:3001')

const PORT = process.env.AGENT_PORT || 3002

// Agent state
interface AgentState {
  id: string
  status: 'idle' | 'running' | 'busy' | 'error'
  currentPlan?: string
  capabilities: string[]
}

const agentState: AgentState = {
  id: uuidv4(),
  status: 'idle',
  capabilities: [
    'code-generation',
    'code-completion',
    'code-explanation',
    'test-generation',
    'refactoring',
    'debugging',
    'planning'
  ]
}

// Socket connection
io.on('connect', () => {
  logger.info('Connected to LocalRepl backend')
  
  // Register agent
  io.emit('agent-register', {
    agentId: agentState.id,
    capabilities: agentState.capabilities,
    status: agentState.status
  })
})

io.on('disconnect', () => {
  logger.warn('Disconnected from LocalRepl backend')
})

io.on('agent-command', async (data) => {
  logger.info('Received agent command:', data)
  
  try {
    const { command, payload } = data
    
    switch (command) {
      case 'generate-code':
        await handleGenerateCode(payload)
        break
      case 'explain-code':
        await handleExplainCode(payload)
        break
      case 'generate-tests':
        await handleGenerateTests(payload)
        break
      case 'refactor-code':
        await handleRefactorCode(payload)
        break
      case 'debug-code':
        await handleDebugCode(payload)
        break
      case 'create-plan':
        await handleCreatePlan(payload)
        break
      case 'execute-plan':
        await handleExecutePlan(payload)
        break
      default:
        logger.warn('Unknown command:', command)
    }
  } catch (error) {
    logger.error('Agent command failed:', error)
    io.emit('agent-error', {
      error: error.message,
      command: data.command
    })
  }
})

// HTTP endpoints for health and status
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    agentId: agentState.id,
    status: agentState.status,
    uptime: process.uptime(),
    capabilities: agentState.capabilities
  })
})

app.get('/status', (req, res) => {
  res.json(agentState)
})

// Agent command handlers
async function handleGenerateCode(payload: any): Promise<void> {
  const { prompt, language, context } = payload
  
  agentState.status = 'busy'
  
  // Simulate AI code generation
  setTimeout(() => {
    const generatedCode = `// Generated ${language} code
// Prompt: ${prompt}
// Context: ${context}

function generatedFunction() {
    console.log("Hello from generated code!");
    return "Success";
}

generatedFunction();`
    
    io.emit('agent-response', {
      type: 'code-generation',
      success: true,
      result: {
        code: generatedCode,
        language,
        description: `Generated ${language} code based on: ${prompt}`
      }
    })
    
    agentState.status = 'idle'
  }, 2000)
}

async function handleExplainCode(payload: any): Promise<void> {
  const { code, language, level = 'intermediate' } = payload
  
  agentState.status = 'busy'
  
  setTimeout(() => {
    const explanation = `Code Explanation (${level} level):

This ${language} code does the following:
1. Defines a function called 'generatedFunction'
2. Logs a message to the console
3. Returns a success string
4. Calls the function

Key concepts:
- Function declaration
- Console logging
- String manipulation
- Function invocation

This is a simple example that demonstrates basic ${language} syntax and common patterns.`
    
    io.emit('agent-response', {
      type: 'code-explanation',
      success: true,
      result: {
        explanation,
        language,
        level
      }
    })
    
    agentState.status = 'idle'
  }, 1500)
}

async function handleGenerateTests(payload: any): Promise<void> {
  const { code, language, framework = 'jest' } = payload
  
  agentState.status = 'busy'
  
  setTimeout(() => {
    const tests = `// Generated tests for ${language} using ${framework}

describe('Generated Function Tests', () => {
    test('should execute successfully', () => {
        const result = generatedFunction();
        expect(result).toBe('Success');
    });
    
    test('should log to console', () => {
        console.log = jest.fn();
        generatedFunction();
        expect(console.log).toHaveBeenCalledWith('Hello from generated code!');
    });
});`
    
    io.emit('agent-response', {
      type: 'test-generation',
      success: true,
      result: {
        tests,
        language,
        framework
      }
    })
    
    agentState.status = 'idle'
  }, 1800)
}

async function handleRefactorCode(payload: any): Promise<void> {
  const { code, goals = [] } = payload
  
  agentState.status = 'busy'
  
  setTimeout(() => {
    const refactoredCode = `// Refactored code
// Original goals: ${goals.join(', ')}

class CodeRefactor {
    constructor() {
        this.init();
    }
    
    init() {
        console.log("Refactored and improved!");
    }
}

const refactorInstance = new CodeRefactor();`
    
    io.emit('agent-response', {
      type: 'code-refactoring',
      success: true,
      result: {
        original: code,
        refactored: refactoredCode,
        changes: [
          'Converted function to class',
          'Added proper encapsulation',
          'Improved readability',
          'Added error handling'
        ]
      }
    })
    
    agentState.status = 'idle'
  }, 2200)
}

async function handleDebugCode(payload: any): Promise<void> {
  const { code, error, language } = payload
  
  agentState.status = 'busy'
  
  setTimeout(() => {
    const debugInfo = `Debug Analysis for ${language} code:

Error: ${error || 'No specific error provided'}

Potential Issues:
1. Variable scoping
2. Missing error handling
3. Asynchronous operation handling
4. Type compatibility

Suggested Fixes:
- Add try-catch blocks
- Validate input parameters
- Check for null/undefined values
- Handle edge cases

Recommendation: Add defensive programming practices and comprehensive error handling.`
    
    io.emit('agent-response', {
      type: 'debug-analysis',
      success: true,
      result: {
        analysis: debugInfo,
        language,
        suggestions: [
          'Add error handling',
          'Validate inputs',
          'Check for edge cases',
          'Add logging'
        ]
      }
    })
    
    agentState.status = 'idle'
  }, 1600)
}

async function handleCreatePlan(payload: any): Promise<void> {
  const { task, projectType, requirements = [] } = payload
  
  agentState.status = 'busy'
  
  setTimeout(() => {
    const plan = {
      id: uuidv4(),
      title: `Plan for: ${task}`,
      description: `Create ${projectType} application: ${task}`,
      steps: [
        {
          id: 'step-1',
          title: 'Project Setup',
          description: 'Initialize project structure and dependencies',
          status: 'pending',
          type: 'setup'
        },
        {
          id: 'step-2',
          title: 'Core Implementation',
          description: 'Implement main functionality',
          status: 'pending',
          type: 'development'
        },
        {
          id: 'step-3',
          title: 'Testing',
          description: 'Create and run tests',
          status: 'pending',
          type: 'testing'
        },
        {
          id: 'step-4',
          title: 'Documentation',
          description: 'Add documentation and comments',
          status: 'pending',
          type: 'documentation'
        }
      ],
      requirements,
      estimatedTime: '2-3 hours',
      complexity: 'medium'
    }
    
    io.emit('agent-response', {
      type: 'plan-creation',
      success: true,
      result: plan
    })
    
    agentState.status = 'idle'
  }, 1200)
}

async function handleExecutePlan(payload: any): Promise<void> {
  const { planId, steps, autonomyLevel = 'guided' } = payload
  
  agentState.status = 'running'
  agentState.currentPlan = planId
  
  io.emit('agent-progress', {
    status: 'started',
    planId,
    autonomyLevel
  })
  
  // Simulate plan execution
  for (const step of steps) {
    if (agentState.status === 'idle') break // Stopped
    
    io.emit('agent-progress', {
      status: 'step-started',
      stepId: step.id,
      stepTitle: step.title
    })
    
    // Simulate step execution time
    await new Promise(resolve => setTimeout(resolve, 3000))
    
    io.emit('agent-progress', {
      status: 'step-completed',
      stepId: step.id,
      stepTitle: step.title,
      result: `Completed: ${step.description}`
    })
  }
  
  agentState.status = 'idle'
  agentState.currentPlan = undefined
  
  io.emit('agent-progress', {
    status: 'completed',
    planId
  })
}

// Start server
server.listen(PORT, () => {
  logger.info(`🚀 LocalRepl Agent Worker started on port ${PORT}`)
  logger.info(`Agent ID: ${agentState.id}`)
  logger.info(`Capabilities: ${agentState.capabilities.join(', ')}`)
  
  if (io.connected) {
    logger.info('Connected to backend server')
  } else {
    logger.warn('Not connected to backend server')
  }
})

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('Received SIGTERM, shutting down gracefully...')
  server.close(() => {
    logger.info('Agent Worker shutdown complete')
    process.exit(0)
  })
})

process.on('SIGINT', () => {
  logger.info('Received SIGINT, shutting down gracefully...')
  server.close(() => {
    logger.info('Agent Worker shutdown complete')
    process.exit(0)
  })
})