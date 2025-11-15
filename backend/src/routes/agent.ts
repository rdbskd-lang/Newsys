import express from 'express'
import { z } from 'zod'
import { asyncErrorHandler, createError } from '../middleware/errorHandler'
import { DatabaseService } from '../services/database'
import { AIService } from '../services/ai'
import { Logger } from '../services/logger'
import { v4 as uuidv4 } from 'uuid'

const router = express.Router()
const logger = new Logger('AgentAPI')
const db = new DatabaseService()
const ai = new AIService()

// Validation schemas
const createPlanSchema = z.object({
  projectId: z.string(),
  mode: z.enum(['plan', 'build', 'edit']),
  instructions: z.string().min(1),
  context: z.object({
    projectType: z.string(),
    currentFiles: z.array(z.any()).default([]),
    selectedFiles: z.array(z.string()).default([])
  }).default({})
})

const executePlanSchema = z.object({
  planId: z.string(),
  autonomyLevel: z.enum(['manual', 'guided', 'full']).default('guided'),
  maxSteps: z.number().min(1).max(50).default(20)
})

const updateStepSchema = z.object({
  stepId: z.string(),
  status: z.enum(['pending', 'running', 'completed', 'failed']),
  result: z.any().optional(),
  error: z.string().optional(),
  artifacts: z.array(z.any()).default([])
})

// GET /api/agent/plans/:id - Get plan status
router.get('/plans/:id', asyncErrorHandler(async (req, res) => {
  const { id } = req.params
  
  const plan = await db.getClient().agentPlan.findUnique({
    where: { id },
    include: {
      project: {
        select: { id: true, name: true, type: true, files: true }
      },
      messages: {
        orderBy: { createdAt: 'asc' }
      }
    }
  })

  if (!plan) {
    throw createError('Plan not found', 404)
  }

  logger.agent('get_plan', id)
  
  res.json({
    success: true,
    data: {
      ...plan,
      steps: Array.isArray(plan.steps) ? plan.steps : []
    }
  })
}))

// POST /api/agent/plan - Create agent plan
router.post('/plan', asyncErrorHandler(async (req, res) => {
  const { projectId, mode, instructions, context } = createPlanSchema.parse(req.body)
  
  const project = await db.getClient().project.findUnique({
    where: { id: projectId },
    include: { files: true }
  })

  if (!project) {
    throw createError('Project not found', 404)
  }

  // Generate plan using AI
  const systemPrompt = getSystemPrompt(mode, project, context)
  
  const completion = await ai.complete({
    provider: 'openai',
    model: 'gpt-4',
    prompt: instructions,
    systemPrompt,
    maxTokens: 2048,
    temperature: 0.3
  })

  if (!completion.success) {
    throw createError(`AI plan generation failed: ${completion.error}`, 500)
  }

  // Parse AI response to extract steps
  const planSteps = parsePlanSteps(completion.content, mode)
  
  // Create plan in database
  const plan = await db.getClient().agentPlan.create({
    data: {
      id: uuidv4(),
      title: `${mode.charAt(0).toUpperCase() + mode.slice(1)}: ${instructions.substring(0, 50)}...`,
      description: instructions,
      mode: mode as any,
      status: 'pending',
      steps: planSteps,
      projectId,
      userId: 'local-user'
    },
    include: {
      project: {
        select: { id: true, name: true, type: true }
      }
    }
  })

  // Create initial agent message
  await db.getClient().agentMessage.create({
    data: {
      id: uuidv4(),
      type: 'system',
      content: `Created ${mode} plan with ${planSteps.length} steps`,
      metadata: {
        planId: plan.id,
        stepsCount: planSteps.length
      },
      planId: plan.id,
      userId: 'local-user'
    }
  })

  logger.agent('create_plan', plan.id, { projectId, mode, steps: planSteps.length })
  
  res.status(201).json({
    success: true,
    data: {
      ...plan,
      steps: planSteps
    },
    message: 'Plan created successfully'
  })
}))

// POST /api/agent/execute - Execute agent plan
router.post('/execute', asyncErrorHandler(async (req, res) => {
  const { planId, autonomyLevel, maxSteps } = executePlanSchema.parse(req.body)
  
  const plan = await db.getClient().agentPlan.findUnique({
    where: { id: planId },
    include: { project: { include: { files: true } } }
  })

  if (!plan) {
    throw createError('Plan not found', 404)
  }

  if (plan.status === 'running') {
    throw createError('Plan is already running', 400)
  }

  // Update plan status
  await db.getClient().agentPlan.update({
    where: { id: planId },
    data: {
      status: 'running',
      currentStep: 0,
      progress: 0
    }
  })

  // Add agent message
  await db.getClient().agentMessage.create({
    data: {
      id: uuidv4(),
      type: 'agent',
      content: `Starting ${plan.mode} execution with ${autonomyLevel} autonomy level`,
      metadata: {
        planId,
        autonomyLevel,
        maxSteps
      },
      planId,
      userId: 'local-user'
    }
  })

  // Execute plan (simulated for now)
  setTimeout(async () => {
    await executePlanSteps(planId, autonomyLevel, maxSteps)
  }, 1000)

  logger.agent('execute_plan', planId, { autonomyLevel, maxSteps })
  
  res.json({
    success: true,
    data: {
      planId,
      status: 'running',
      autonomyLevel
    },
    message: 'Plan execution started'
  })
}))

// POST /api/agent/stop/:id - Stop running plan
router.post('/stop/:id', asyncErrorHandler(async (req, res) => {
  const { id } = req.params
  
  const plan = await db.getClient().agentPlan.findUnique({
    where: { id }
  })

  if (!plan) {
    throw createError('Plan not found', 404)
  }

  if (plan.status !== 'running') {
    throw createError('Plan is not running', 400)
  }

  // Update plan status
  await db.getClient().agentPlan.update({
    where: { id },
    data: {
      status: 'stopped',
      progress: 0
    }
  })

  // Add stop message
  await db.getClient().agentMessage.create({
    data: {
      id: uuidv4(),
      type: 'system',
      content: 'Plan execution stopped by user',
      metadata: { planId: id },
      planId: id,
      userId: 'local-user'
    }
  })

  logger.agent('stop_plan', id)
  
  res.json({
    success: true,
    message: 'Plan stopped successfully'
  })
}))

// POST /api/agent/step - Update step status
router.post('/step', asyncErrorHandler(async (req, res) => {
  const { stepId, status, result, error, artifacts } = updateStepSchema.parse(req.body)
  
  const plan = await db.getClient().agentPlan.findUnique({
    where: { id: stepId.split('-')[0] } // Extract plan ID from step ID
  })

  if (!plan) {
    throw createError('Plan not found', 404)
  }

  const steps = Array.isArray(plan.steps) ? plan.steps : []
  const stepIndex = steps.findIndex((step: any) => step.id === stepId)
  
  if (stepIndex === -1) {
    throw createError('Step not found', 404)
  }

  // Update step
  steps[stepIndex] = {
    ...steps[stepIndex],
    status,
    result,
    error,
    artifacts,
    completedAt: status === 'completed' || status === 'failed' ? new Date().toISOString() : undefined
  }

  // Update progress
  const completedSteps = steps.filter((step: any) => step.status === 'completed').length
  const progress = (completedSteps / steps.length) * 100

  // Update plan
  await db.getClient().agentPlan.update({
    where: { id: plan.id },
    data: {
      steps,
      currentStep: stepIndex + 1,
      progress,
      status: status === 'failed' ? 'failed' : (completedSteps === steps.length ? 'completed' : 'running')
    }
  })

  // Add step message
  await db.getClient().agentMessage.create({
    data: {
      id: uuidv4(),
      type: status === 'failed' ? 'error' : 'agent',
      content: `Step ${stepIndex + 1} ${status}: ${steps[stepIndex].title}`,
      artifacts: artifacts || [],
      metadata: {
        stepId,
        status,
        result,
        error
      },
      planId: plan.id,
      userId: 'local-user'
    }
  })

  logger.agent('update_step', plan.id, { stepId, status })
  
  res.json({
    success: true,
    data: {
      stepId,
      status,
      progress,
      totalSteps: steps.length,
      completedSteps
    },
    message: 'Step updated successfully'
  })
}))

// GET /api/agent/messages/:planId - Get agent messages for a plan
router.get('/messages/:planId', asyncErrorHandler(async (req, res) => {
  const { planId } = req.params
  
  const messages = await db.getClient().agentMessage.findMany({
    where: { planId },
    orderBy: { createdAt: 'asc' }
  })

  res.json({
    success: true,
    data: messages
  })
}))

// POST /api/agent/message - Add agent message
router.post('/message', asyncErrorHandler(async (req, res) => {
  const { planId, type, content, artifacts, metadata } = req.body
  
  if (!planId || !type || !content) {
    throw createError('Missing required fields', 400)
  }

  const message = await db.getClient().agentMessage.create({
    data: {
      id: uuidv4(),
      type,
      content,
      artifacts: artifacts || [],
      metadata: metadata || {},
      planId,
      userId: 'local-user'
    }
  })

  res.status(201).json({
    success: true,
    data: message,
    message: 'Message added successfully'
  })
}))

// Helper functions
function getSystemPrompt(mode: string, project: any, context: any): string {
  const basePrompt = `You are LocalRepl Agent - an autonomous developer assistant. You help create, build, and modify projects based on user instructions.

Project Context:
- Name: ${project.name}
- Type: ${project.type}
- Runtime: ${(project.settings as any)?.runtime || 'node'}

Your current mode is: ${mode.toUpperCase()}

`
  
  switch (mode) {
    case 'plan':
      return basePrompt + `In PLAN mode:
1. Analyze the user's request thoroughly
2. Break it down into actionable steps
3. Create a detailed plan with specific file operations, commands, and tests
4. Focus on project structure and dependencies
5. Estimate effort and identify potential challenges

Return your plan as a JSON array of steps.`
      
    case 'build':
      return basePrompt + `In BUILD mode:
1. Follow the provided plan or create one if needed
2. Execute each step systematically
3. Write clean, functional code
4. Handle dependencies and configuration
5. Test your changes as you go
6. Report progress and any issues

Return your response as a detailed report of what was accomplished.`
      
    case 'edit':
      return basePrompt + `In EDIT mode:
1. Focus on modifying existing files
2. Make targeted, minimal changes
3. Maintain code quality and consistency
4. Preserve existing functionality
5. Add tests for new features

Return your response explaining what was changed and why.`
      
    default:
      return basePrompt + 'Provide helpful development assistance based on the mode specified.'
  }
}

function parsePlanSteps(aiResponse: string, mode: string): any[] {
  try {
    // Try to parse as JSON first
    const steps = JSON.parse(aiResponse)
    if (Array.isArray(steps)) {
      return steps.map((step, index) => ({
        id: `${mode}-step-${index + 1}-${Date.now()}`,
        type: step.type || 'unknown',
        title: step.title || step.description || `Step ${index + 1}`,
        description: step.description || step.title || '',
        status: 'pending',
        order: index + 1,
        metadata: {
          originalStep: step
        }
      }))
    }
  } catch {
    // Fall back to parsing as text
    return parseTextSteps(aiResponse, mode)
  }
  
  return parseTextSteps(aiResponse, mode)
}

function parseTextSteps(text: string, mode: string): any[] {
  const lines = text.split('\n').filter(line => line.trim())
  const steps: any[] = []
  
  for (let i = 0; i < Math.min(lines.length, 10); i++) {
    const line = lines[i].trim()
    if (line) {
      steps.push({
        id: `${mode}-step-${i + 1}-${Date.now()}`,
        type: 'action',
        title: line,
        description: line,
        status: 'pending',
        order: i + 1
      })
    }
  }
  
  return steps
}

async function executePlanSteps(planId: string, autonomyLevel: string, maxSteps: number): Promise<void> {
  const plan = await db.getClient().agentPlan.findUnique({
    where: { id: planId }
  })

  if (!plan) return

  const steps = Array.isArray(plan.steps) ? plan.steps : []
  const stepsToExecute = Math.min(steps.length, maxSteps)

  for (let i = 0; i < stepsToExecute; i++) {
    const step = steps[i]
    
    if (autonomyLevel === 'manual' && i > 0) {
      // Wait for user approval
      break
    }
    
    // Update step to running
    await updatePlanStep(planId, step.id, 'running')
    
    // Simulate step execution
    await new Promise(resolve => setTimeout(resolve, 2000))
    
    // Update step to completed
    await updatePlanStep(planId, step.id, 'completed', {
      result: `Completed ${step.title}`,
      duration: 2000
    })
  }

  // Update final plan status
  await db.getClient().agentPlan.update({
    where: { id: planId },
    data: {
      status: 'completed',
      progress: 100
    }
  })
}

async function updatePlanStep(planId: string, stepId: string, status: string, result?: any): Promise<void> {
  const plan = await db.getClient().agentPlan.findUnique({
    where: { id: planId }
  })

  if (!plan) return

  const steps = Array.isArray(plan.steps) ? plan.steps : []
  const stepIndex = steps.findIndex((step: any) => step.id === stepId)
  
  if (stepIndex !== -1) {
    steps[stepIndex] = {
      ...steps[stepIndex],
      status,
      result,
      completedAt: status === 'completed' || status === 'failed' ? new Date().toISOString() : undefined
    }
  }

  await db.getClient().agentPlan.update({
    where: { id: planId },
    data: { steps }
  })
}

export default router