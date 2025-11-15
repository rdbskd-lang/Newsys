import React, { useEffect, useRef, useState } from 'react'
import { 
  MessageSquare, 
  User, 
  Bot, 
  AlertCircle, 
  Clock, 
  CheckCircle,
  Loader2,
  Download,
  Eye,
  Play
} from 'lucide-react'
import { useAppStore, AgentMessage, AgentArtifact } from '../stores/appStore'
import { formatDistanceToNow } from 'date-fns'

const ChatPanel: React.FC = () => {
  const { 
    agentMessages, 
    currentPlan, 
    isAgentRunning, 
    currentProject,
    agentMode 
  } = useAppStore()
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [expandedArtifacts, setExpandedArtifacts] = useState<Set<string>>(new Set())

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [agentMessages])

  const getAgentIcon = (messageType: string) => {
    switch (messageType) {
      case 'user':
        return <User className="w-5 h-5" />
      case 'agent':
        return <Bot className="w-5 h-5" />
      case 'system':
        return <AlertCircle className="w-5 h-5" />
      case 'error':
        return <AlertCircle className="w-5 h-5 text-red-400" />
      default:
        return <MessageSquare className="w-5 h-5" />
    }
  }

  const getAgentName = (messageType: string) => {
    switch (messageType) {
      case 'user':
        return 'You'
      case 'agent':
        return `Agent ${agentMode.charAt(0).toUpperCase() + agentMode.slice(1)}`
      case 'system':
        return 'System'
      case 'error':
        return 'Error'
      default:
        return 'Unknown'
    }
  }

  const formatTimestamp = (date: Date) => {
    return formatDistanceToNow(new Date(date), { addSuffix: true })
  }

  const toggleArtifact = (artifactId: string) => {
    setExpandedArtifacts(prev => {
      const newSet = new Set(prev)
      if (newSet.has(artifactId)) {
        newSet.delete(artifactId)
      } else {
        newSet.add(artifactId)
      }
      return newSet
    })
  }

  const renderArtifact = (artifact: AgentArtifact) => {
    const isExpanded = expandedArtifacts.has(artifact.id)

    switch (artifact.type) {
      case 'file':
        return (
          <div key={artifact.id} className="mt-2">
            <button
              onClick={() => toggleArtifact(artifact.id)}
              className="flex items-center space-x-2 text-blue-400 hover:text-blue-300 text-sm"
            >
              {isExpanded ? <Eye className="w-4 h-4" /> : <Download className="w-4 h-4" />}
              <span>{artifact.name}</span>
            </button>
            {isExpanded && (
              <div className="mt-2 p-3 bg-gray-800 rounded border">
                <pre className="text-xs text-gray-300 overflow-auto max-h-40">
                  {typeof artifact.content === 'string' ? artifact.content : JSON.stringify(artifact.content, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )

      case 'image':
        return (
          <div key={artifact.id} className="mt-2">
            <img
              src={artifact.content}
              alt={artifact.name}
              className="max-w-full h-auto rounded border"
            />
            <p className="text-xs text-gray-400 mt-1">{artifact.name}</p>
          </div>
        )

      case 'log':
        return (
          <div key={artifact.id} className="mt-2">
            <button
              onClick={() => toggleArtifact(artifact.id)}
              className="text-blue-400 hover:text-blue-300 text-sm"
            >
              {isExpanded ? 'Hide' : 'Show'} logs ({artifact.name})
            </button>
            {isExpanded && (
              <div className="mt-2 p-3 bg-black rounded font-mono text-sm">
                <pre className="text-green-400 overflow-auto max-h-40">
                  {artifact.content}
                </pre>
              </div>
            )}
          </div>
        )

      case 'code':
        return (
          <div key={artifact.id} className="mt-2">
            <div className="bg-gray-800 rounded border p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">{artifact.name}</span>
                <button
                  onClick={() => navigator.clipboard.writeText(artifact.content)}
                  className="text-xs text-blue-400 hover:text-blue-300"
                >
                  Copy
                </button>
              </div>
              <pre className="text-xs text-gray-300 overflow-auto">
                {artifact.content}
              </pre>
            </div>
          </div>
        )

      default:
        return (
          <div key={artifact.id} className="mt-2 text-sm text-gray-400">
            {artifact.name}: {JSON.stringify(artifact.content)}
          </div>
        )
    }
  }

  const renderPlan = () => {
    if (!currentPlan) return null

    return (
      <div className="mb-6 p-4 bg-gray-800 rounded-lg border border-gray-700">
        <div className="flex items-center space-x-2 mb-3">
          <Play className="w-4 h-4 text-blue-400" />
          <h3 className="font-medium text-white">{currentPlan.title}</h3>
        </div>
        
        <p className="text-sm text-gray-300 mb-4">{currentPlan.description}</p>
        
        <div className="space-y-2">
          {currentPlan.steps.map((step, index) => (
            <div key={step.id} className="flex items-start space-x-3">
              <div className="flex-shrink-0 mt-1">
                {step.status === 'completed' && (
                  <CheckCircle className="w-4 h-4 text-green-400" />
                )}
                {step.status === 'running' && (
                  <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
                )}
                {step.status === 'failed' && (
                  <AlertCircle className="w-4 h-4 text-red-400" />
                )}
                {step.status === 'pending' && (
                  <div className="w-4 h-4 rounded-full border-2 border-gray-600" />
                )}
              </div>
              
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-300">{step.title}</p>
                <p className="text-xs text-gray-400">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const renderMessage = (message: AgentMessage) => {
    const isUser = message.type === 'user'
    const isAgent = message.type === 'agent'
    const isSystem = message.type === 'system'

    return (
      <div key={message.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
        <div className={`max-w-4xl ${isUser ? 'ml-8' : ''}`}>
          {/* Message Header */}
          <div className={`flex items-center space-x-2 mb-2 ${isUser ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex items-center space-x-2 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
              <div className={`p-1 rounded-full ${
                isUser ? 'bg-blue-600' : 
                isAgent ? 'bg-purple-600' : 
                isSystem ? 'bg-gray-600' : 'bg-red-600'
              }`}>
                {getAgentIcon(message.type)}
              </div>
              <span className="text-sm font-medium text-gray-300">
                {getAgentName(message.type)}
              </span>
              <span className="text-xs text-gray-500 flex items-center">
                <Clock className="w-3 h-3 mr-1" />
                {formatTimestamp(message.timestamp)}
              </span>
            </div>
          </div>

          {/* Message Content */}
          <div className={`rounded-lg p-3 ${
            isUser ? 'bg-blue-600 text-white ml-4' : 
            isAgent ? 'bg-gray-800 border border-gray-700 mr-4' :
            'bg-gray-700 text-gray-200'
          }`}>
            <div className="text-sm whitespace-pre-wrap">{message.content}</div>
            
            {/* Artifacts */}
            {message.artifacts && message.artifacts.length > 0 && (
              <div className="mt-3 border-t border-gray-600 pt-3">
                <p className="text-xs text-gray-400 mb-2">Generated artifacts:</p>
                {message.artifacts.map(renderArtifact)}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Bot className="w-6 h-6 text-blue-400" />
            <div>
              <h2 className="text-lg font-semibold text-white">
                {currentProject ? currentProject.name : 'LocalRepl Assistant'}
              </h2>
              <p className="text-sm text-gray-400">
                AI-powered development in {agentMode} mode
              </p>
            </div>
          </div>
          
          {isAgentRunning && (
            <div className="flex items-center space-x-2 text-blue-400">
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
              <span className="text-sm">Processing...</span>
            </div>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4">
        {agentMessages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-center">
            <div className="max-w-md">
              <Bot className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-400 mb-2">
                Welcome to LocalRepl
              </h3>
              <p className="text-sm text-gray-500">
                Describe what you want to build and I'll help you create it. 
                I can generate code, test it, and iterate until it's perfect.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Current Plan */}
            {renderPlan()}
            
            {/* Messages */}
            {agentMessages.map(renderMessage)}
          </>
        )}
        
        {/* Scroll anchor */}
        <div ref={messagesEndRef} />
      </div>
    </div>
  )
}

export default ChatPanel