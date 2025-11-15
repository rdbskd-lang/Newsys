import React, { useEffect, useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAppStore } from './stores/appStore'
import { useElectronAPI } from './hooks/useElectronAPI'
import Sidebar from './components/Sidebar'
import ChatPanel from './components/ChatPanel'
import ConsolePanel from './components/ConsolePanel'
import PreviewPanel from './components/PreviewPanel'
import AgentInput from './components/AgentInput'
import ProjectManager from './components/ProjectManager'
import Settings from './components/Settings'
import LoadingScreen from './components/LoadingScreen'

function App() {
  const { 
    isLoading, 
    currentProject, 
    isConnected,
    selectedFile,
    agentMode,
    isAgentRunning 
  } = useAppStore()
  
  const { getSystemInfo, onMenuAction } = useElectronAPI()
  const [systemInfo, setSystemInfo] = useState<any>(null)

  useEffect(() => {
    const initApp = async () => {
      try {
        const info = await getSystemInfo()
        setSystemInfo(info)
        
        // Listen for menu actions
        onMenuAction((action, data) => {
          switch (action) {
            case 'menu-new-project':
              // Handle new project
              break
            case 'menu-open-project':
              // Handle open project
              break
            case 'menu-settings':
              // Open settings
              break
            case 'menu-run-project':
              // Run current project
              break
            case 'menu-stop-project':
              // Stop running project
              break
            default:
              console.log('Menu action:', action)
          }
        })
      } catch (error) {
        console.error('Failed to initialize app:', error)
      }
    }

    initApp()
  }, [])

  if (isLoading) {
    return <LoadingScreen />
  }

  return (
    <div className="h-screen flex bg-gray-900 text-gray-100 overflow-hidden">
      {/* Toaster for notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#374151',
            color: '#f9fafb',
            border: '1px solid #4b5563',
          },
        }}
      />

      {/* Left Sidebar - Projects and Tools */}
      <div className="w-80 flex-shrink-0 bg-gray-800 border-r border-gray-700 flex flex-col">
        <Sidebar />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="h-12 bg-gray-800 border-b border-gray-700 flex items-center px-4">
          <div className="flex items-center space-x-4">
            <h1 className="text-lg font-semibold">LocalRepl</h1>
            {currentProject && (
              <>
                <span className="text-gray-400">•</span>
                <span className="text-blue-400">{currentProject.name}</span>
                <span className="text-gray-500 text-sm">
                  ({currentProject.files?.length || 0} files)
                </span>
              </>
            )}
          </div>
          
          <div className="flex-1 flex justify-end items-center space-x-2">
            {/* Connection Status */}
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-green-400' : 'bg-red-400'
              }`} />
              <span className="text-xs text-gray-400">
                {isConnected ? 'Connected' : 'Disconnected'}
              </span>
            </div>

            {/* Agent Status */}
            {isAgentRunning && (
              <div className="flex items-center space-x-1 text-blue-400">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                <span className="text-xs">Agent Active</span>
              </div>
            )}
          </div>
        </div>

        {/* Main Content - Three Column Layout */}
        <div className="flex-1 flex overflow-hidden">
          {/* Center Panel - Chat/Agent Interface */}
          <div className="flex-1 flex flex-col">
            <div className="flex-1 p-4 overflow-hidden">
              <ChatPanel />
            </div>
            
            {/* Bottom Input Area */}
            <div className="border-t border-gray-700 p-4">
              <AgentInput />
            </div>
          </div>

          {/* Right Panel - Console/Preview/Files */}
          <div className="w-96 bg-gray-900 border-l border-gray-700 flex flex-col">
            <ConsolePanel />
          </div>
        </div>
      </div>

      {/* Routes for full-screen components */}
      <Routes>
        <Route path="/projects" element={<ProjectManager />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </div>
  )
}

export default App