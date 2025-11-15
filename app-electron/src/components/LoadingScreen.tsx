import React from 'react'
import { Loader2, Code, Sparkles } from 'lucide-react'

const LoadingScreen: React.FC = () => {
  return (
    <div className="h-screen bg-gray-900 flex items-center justify-center">
      <div className="text-center">
        <div className="relative mb-8">
          <div className="w-20 h-20 mx-auto mb-4 relative">
            <div className="absolute inset-0 bg-blue-600 rounded-full opacity-20 animate-pulse" />
            <div className="absolute inset-2 bg-blue-600 rounded-full opacity-40 animate-pulse animation-delay-200" />
            <div className="absolute inset-4 bg-blue-600 rounded-full opacity-60 animate-pulse animation-delay-400" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Code className="w-8 h-8 text-blue-400" />
            </div>
          </div>
        </div>

        <h1 className="text-3xl font-bold text-white mb-2">LocalRepl</h1>
        <p className="text-gray-400 mb-8">AI-Powered Development Environment</p>

        <div className="flex items-center justify-center space-x-2 mb-6">
          <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
          <span className="text-gray-300">Initializing workspace...</span>
        </div>

        <div className="space-y-2 text-sm text-gray-500">
          <div className="flex items-center justify-center space-x-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span>Setting up AI assistant</span>
          </div>
          <div className="flex items-center justify-center space-x-2">
            <div className="w-4 h-4 border-2 border-green-400 border-t-transparent rounded-full animate-spin" />
            <span>Preparing development environment</span>
          </div>
        </div>

        <div className="mt-8 max-w-md mx-auto">
          <div className="bg-gray-800 rounded-lg p-4 text-left">
            <h3 className="text-sm font-medium text-gray-300 mb-2">Features loading...</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">Code Editor</span>
                <div className="w-12 h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full w-3/4 animate-pulse" />
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">AI Agent</span>
                <div className="w-12 h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-purple-600 rounded-full w-1/2 animate-pulse" />
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">Sandbox</span>
                <div className="w-12 h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-green-600 rounded-full w-full animate-pulse" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-gray-600 mt-6">
          Building the future of local development...
        </p>
      </div>
    </div>
  )
}

export default LoadingScreen