import React, { useState } from 'react'
import { 
  Terminal, 
  Monitor, 
  FolderTree, 
  Code,
  Play, 
  Square, 
  RotateCcw,
  Download,
  Settings,
  AlertCircle
} from 'lucide-react'
import { useAppStore } from '../stores/appStore'
import ConsoleTab from './ConsoleTab'
import PreviewTab from './PreviewTab'
import FilesTab from './FilesTab'
import FileEditor from './FileEditor'

const ConsolePanel: React.FC = () => {
  const { activeTab, setActiveTab, currentProject, selectedFile } = useAppStore()
  const [isRunning, setIsRunning] = useState(false)

  const tabs = [
    { 
      id: 'console', 
      label: 'Console', 
      icon: Terminal,
      component: ConsoleTab
    },
    { 
      id: 'preview', 
      label: 'Preview', 
      icon: Monitor,
      component: PreviewTab
    },
    { 
      id: 'files', 
      label: 'Files', 
      icon: FolderTree,
      component: FilesTab
    }
  ]

  // Add Editor tab if a file is selected
  if (selectedFile && !tabs.find(tab => tab.id === 'editor')) {
    tabs.splice(3, 0, {
      id: 'editor',
      label: `Editor: ${selectedFile.name}`,
      icon: Code,
      component: FileEditor
    })
  }

  const handleRun = () => {
    setIsRunning(true)
    // Simulate running
    setTimeout(() => {
      setIsRunning(false)
    }, 3000)
  }

  const handleStop = () => {
    setIsRunning(false)
  }

  const currentTab = tabs.find(tab => tab.id === activeTab)
  const CurrentComponent = currentTab?.component || ConsoleTab

  return (
    <div className="h-full flex flex-col bg-gray-900">
      {/* Tab Header */}
      <div className="flex items-center justify-between border-b border-gray-700 p-3">
        <div className="flex items-center space-x-1">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-gray-700 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* Controls */}
        <div className="flex items-center space-x-2">
          {activeTab !== 'files' && (
            <>
              <button
                onClick={isRunning ? handleStop : handleRun}
                disabled={!currentProject}
                className={`flex items-center space-x-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
                  isRunning
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-green-600 hover:bg-green-700 text-white disabled:bg-gray-600 disabled:cursor-not-allowed'
                }`}
              >
                {isRunning ? (
                  <>
                    <Square className="w-3 h-3" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" />
                    <span>Run</span>
                  </>
                )}
              </button>

              <button
                className="p-1 text-gray-400 hover:text-white transition-colors"
                title="Restart"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </>
          )}
          
          <button
            className="p-1 text-gray-400 hover:text-white transition-colors"
            title="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden">
        <CurrentComponent />
      </div>

      {/* Status Bar */}
      <div className="border-t border-gray-700 px-3 py-2">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-4">
            <span>
              Project: {currentProject?.name || 'None'}
            </span>
            {currentProject?.status && (
              <>
                <span>•</span>
                <span className={`flex items-center space-x-1 ${
                  currentProject.status === 'running' ? 'text-green-400' :
                  currentProject.status === 'building' ? 'text-yellow-400' :
                  currentProject.status === 'error' ? 'text-red-400' :
                  'text-gray-400'
                }`}>
                  <div className={`w-2 h-2 rounded-full ${
                    currentProject.status === 'running' ? 'bg-green-400' :
                    currentProject.status === 'building' ? 'bg-yellow-400' :
                    currentProject.status === 'error' ? 'bg-red-400' :
                    'bg-gray-400'
                  }`} />
                  <span>{currentProject.status}</span>
                </span>
              </>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            {currentProject?.port && (
              <span>Port: {currentProject.port}</span>
            )}
            <span>•</span>
            <span>{currentTab?.label}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ConsolePanel