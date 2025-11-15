import React, { useState, useRef, useEffect } from 'react'
import { 
  Send, 
  Play, 
  Pause, 
  Square, 
  Settings, 
  Paperclip,
  FolderOpen,
  Command,
  Loader2
} from 'lucide-react'
import { useAppStore } from '../stores/appStore'

const AgentInput: React.FC = () => {
  const { 
    agentMode, 
    setAgentMode, 
    isAgentRunning, 
    setAgentRunning,
    addAgentMessage,
    currentProject 
  } = useAppStore()
  
  const [inputValue, setInputValue] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const modeOptions = [
    { value: 'plan', label: 'Plan', icon: Command },
    { value: 'build', label: 'Build', icon: Play },
    { value: 'edit', label: 'Edit', icon: Settings }
  ]

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`
    }
  }, [inputValue])

  const handleSubmit = async () => {
    if (!inputValue.trim() || isProcessing) return

    const userMessage = {
      id: Date.now().toString(),
      type: 'user' as const,
      content: inputValue.trim(),
      timestamp: new Date(),
      artifacts: []
    }

    addAgentMessage(userMessage)
    setInputValue('')
    setIsProcessing(true)
    setAgentRunning(true)

    // Simulate agent response (in real implementation, this would call the backend)
    setTimeout(() => {
      const agentResponse = {
        id: (Date.now() + 1).toString(),
        type: 'agent' as const,
        content: `I'm working on "${inputValue.trim()}" in ${agentMode} mode. This might take a few moments...`,
        timestamp: new Date(),
        artifacts: []
      }
      
      addAgentMessage(agentResponse)
      setIsProcessing(false)
      
      // Simulate completion after 3-5 seconds
      setTimeout(() => {
        const completionMessage = {
          id: (Date.now() + 2).toString(),
          type: 'agent' as const,
          content: `I've completed the ${agentMode} operation. You can now review the changes or continue with additional instructions.`,
          timestamp: new Date(),
          artifacts: []
        }
        
        addAgentMessage(completionMessage)
        setAgentRunning(false)
      }, 4000)
    }, 2000)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleStop = () => {
    setAgentRunning(false)
    setIsProcessing(false)
    
    const stopMessage = {
      id: Date.now().toString(),
      type: 'system' as const,
      content: 'Agent operation has been stopped.',
      timestamp: new Date(),
      artifacts: []
    }
    
    addAgentMessage(stopMessage)
  }

  const handleModeChange = (mode: 'plan' | 'build' | 'edit') => {
    setAgentMode(mode)
    
    const modeMessage = {
      id: Date.now().toString(),
      type: 'system' as const,
      content: `Switched to ${mode} mode. I'll now help you ${mode} your project.`,
      timestamp: new Date(),
      artifacts: []
    }
    
    addAgentMessage(modeMessage)
  }

  return (
    <div className="bg-gray-800 border-t border-gray-700 p-4">
      {/* Agent Mode Switches */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-400">Agent Mode:</span>
          <div className="flex bg-gray-700 rounded-lg p-1">
            {modeOptions.map((option) => {
              const Icon = option.icon
              const isActive = agentMode === option.value
              
              return (
                <button
                  key={option.value}
                  onClick={() => handleModeChange(option.value as 'plan' | 'build' | 'edit')}
                  className={`flex items-center space-x-2 px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:text-white hover:bg-gray-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{option.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Keyboard Shortcut Hint */}
        <div className="text-xs text-gray-500">
          Ctrl+I to switch modes
        </div>
      </div>

      {/* Input Area */}
      <div className="flex items-end space-x-3">
        {/* Build Button */}
        <button
          onClick={isProcessing ? handleStop : handleSubmit}
          disabled={!inputValue.trim() && !isAgentRunning}
          className={`flex items-center space-x-2 px-4 py-2 rounded-md font-medium transition-colors ${
            isAgentRunning
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-green-600 hover:bg-green-700 text-white disabled:bg-gray-600 disabled:cursor-not-allowed'
          }`}
        >
          {isProcessing ? (
            <>
              <Square className="w-4 h-4" />
              <span>Stop</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              <span>Build</span>
            </>
          )}
        </button>

        {/* Input Field */}
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isAgentRunning ? "Agent is working..." : "Make, test, iterate..."}
            disabled={isAgentRunning}
            className="w-full bg-gray-700 border border-gray-600 text-white placeholder-gray-400 rounded-md px-3 py-2 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ minHeight: '40px', maxHeight: '120px' }}
          />
          
          {/* Input Actions */}
          <div className="absolute right-2 bottom-2 flex items-center space-x-1">
            <button
              className="p-1 text-gray-400 hover:text-white transition-colors"
              title="Attach file"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            
            <button
              className="p-1 text-gray-400 hover:text-white transition-colors"
              title="Insert from files"
            >
              <FolderOpen className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Send Button */}
        <button
          onClick={handleSubmit}
          disabled={!inputValue.trim() || isProcessing}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white p-2 rounded-md transition-colors"
        >
          {isProcessing ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <Send className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
        <div className="flex items-center space-x-4">
          <span>
            Current Project: {currentProject?.name || 'No project selected'}
          </span>
          <span>•</span>
          <span>
            Mode: {agentMode.charAt(0).toUpperCase() + agentMode.slice(1)}
          </span>
        </div>
        
        <div className="flex items-center space-x-2">
          {isAgentRunning && (
            <>
              <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
              <span>Agent active</span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default AgentInput