import React, { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { 
  Plus, 
  Download, 
  Home, 
  FolderOpen, 
  Cloud, 
  Settings, 
  Zap, 
  ExternalLink,
  ChevronDown,
  ChevronRight
} from 'lucide-react'
import { useAppStore } from '../stores/appStore'

const Sidebar: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { 
    projects, 
    currentProject, 
    setCurrentProject, 
    settings 
  } = useAppStore()
  
  const [showProjectDetails, setShowProjectDetails] = useState(false)

  const menuItems = [
    { icon: Home, label: 'Home', path: '/' },
    { icon: FolderOpen, label: 'My Projects', path: '/projects' },
    { icon: Cloud, label: 'Published', path: '/published' },
    { icon: Zap, label: 'Integrations', path: '/integrations' },
    { icon: Settings, label: 'Settings', path: '/settings' }
  ]

  const handleCreateProject = () => {
    // This would open a modal for project creation
    console.log('Create new project')
  }

  const handleImportCode = () => {
    // This would open file picker for importing existing projects
    console.log('Import code')
  }

  return (
    <div className="h-full flex flex-col bg-gray-800">
      {/* Create App Button */}
      <div className="p-4 border-b border-gray-700">
        <button
          onClick={handleCreateProject}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-md transition-colors flex items-center justify-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Create App</span>
        </button>
        
        <button
          onClick={handleImportCode}
          className="w-full mt-2 bg-gray-700 hover:bg-gray-600 text-white font-medium py-2 px-4 rounded-md transition-colors flex items-center justify-center space-x-2"
        >
          <Download className="w-4 h-4" />
          <span>Import code</span>
        </button>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4">
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path
            return (
              <li key={item.path}>
                <button
                  onClick={() => navigate(item.path)}
                  className={`w-full flex items-center px-3 py-2 rounded-md text-left transition-colors ${
                    isActive 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  <item.icon className="w-5 h-5 mr-3" />
                  <span className="font-medium">{item.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Current Project Section */}
      {currentProject && (
        <div className="border-t border-gray-700 p-4">
          <div className="mb-4">
            <h3 className="text-sm font-medium text-gray-300 mb-2">Current Project</h3>
            <div className="bg-gray-700 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-white truncate">{currentProject.name}</h4>
                <div className={`w-2 h-2 rounded-full ${
                  currentProject.status === 'running' ? 'bg-green-400' :
                  currentProject.status === 'building' ? 'bg-yellow-400' :
                  currentProject.status === 'error' ? 'bg-red-400' :
                  'bg-gray-400'
                }`} />
              </div>
              <p className="text-xs text-gray-400">{currentProject.type}</p>
              <div className="mt-2 text-xs text-gray-500">
                {currentProject.files?.length || 0} files
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Account/Usage Section */}
      <div className="border-t border-gray-700 p-4">
        <div className="mb-4">
          <h3 className="text-sm font-medium text-gray-300 mb-3">LocalRepl Pro</h3>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-blue-600 rounded-sm flex items-center justify-center">
                  <span className="text-xs text-white font-bold">{projects.length}</span>
                </div>
                <span className="text-sm text-gray-400">Projects Created</span>
              </div>
              <span className="text-xs text-gray-500">
                {projects.length}/∞
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Zap className="w-4 h-4 text-purple-400" />
                <span className="text-sm text-gray-400">Agent Usage</span>
              </div>
              <span className="text-xs text-gray-500">0%</span>
            </div>
          </div>
          
          <button
            onClick={() => navigate('/settings')}
            className="w-full mt-3 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition-colors flex items-center justify-center space-x-2"
          >
            <span>Upgrade to Pro</span>
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Install Section */}
      <div className="border-t border-gray-700 p-4">
        <div className="text-xs text-gray-500 mb-2">
          Install LocalRepl on other devices
        </div>
        <div className="flex space-x-2">
          <button className="flex-1 bg-gray-700 hover:bg-gray-600 text-white text-xs py-2 px-3 rounded transition-colors">
            Desktop
          </button>
          <button className="flex-1 bg-gray-700 hover:bg-gray-600 text-white text-xs py-2 px-3 rounded transition-colors">
            Mobile
          </button>
        </div>
      </div>
    </div>
  )
}

export default Sidebar