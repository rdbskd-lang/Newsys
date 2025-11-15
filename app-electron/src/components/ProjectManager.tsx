import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  ArrowLeft, 
  Plus, 
  FolderOpen, 
  Calendar, 
  Clock,
  Play,
  MoreVertical,
  Search,
  Filter,
  Grid,
  List
} from 'lucide-react'
import { useAppStore } from '../stores/appStore'

const ProjectManager: React.FC = () => {
  const navigate = useNavigate()
  const { projects, setCurrentProject, deleteProject } = useAppStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [filterType, setFilterType] = useState<string>('all')

  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         project.description?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFilter = filterType === 'all' || project.type === filterType
    
    return matchesSearch && matchesFilter
  })

  const handleOpenProject = (project: any) => {
    setCurrentProject(project)
    navigate('/')
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date))
  }

  const getProjectTypeColor = (type: string) => {
    switch (type) {
      case 'web-app':
        return 'bg-blue-600'
      case 'desktop-app':
        return 'bg-green-600'
      case 'cli':
        return 'bg-purple-600'
      case 'api':
        return 'bg-orange-600'
      case 'library':
        return 'bg-pink-600'
      default:
        return 'bg-gray-600'
    }
  }

  const renderGridView = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {filteredProjects.map((project) => (
        <div key={project.id} className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden hover:border-gray-600 transition-colors">
          <div className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div className={`w-12 h-12 rounded-lg ${getProjectTypeColor(project.type)} flex items-center justify-center`}>
                <FolderOpen className="w-6 h-6 text-white" />
              </div>
              
              <button className="p-1 text-gray-400 hover:text-white">
                <MoreVertical className="w-4 h-4" />
              </button>
            </div>

            <h3 className="text-lg font-semibold text-white mb-2 truncate">{project.name}</h3>
            <p className="text-sm text-gray-400 mb-4 line-clamp-2">{project.description || 'No description'}</p>

            <div className="flex items-center justify-between mb-4">
              <span className={`px-2 py-1 rounded text-xs font-medium text-white ${getProjectTypeColor(project.type)}`}>
                {project.type}
              </span>
              
              <span className={`px-2 py-1 rounded text-xs font-medium ${
                project.status === 'running' ? 'bg-green-900 text-green-400' :
                project.status === 'building' ? 'bg-yellow-900 text-yellow-400' :
                project.status === 'error' ? 'bg-red-900 text-red-400' :
                'bg-gray-700 text-gray-400'
              }`}>
                {project.status}
              </span>
            </div>

            <div className="text-xs text-gray-500 space-y-1 mb-4">
              <div className="flex items-center space-x-1">
                <Calendar className="w-3 h-3" />
                <span>Created {formatDate(project.createdAt)}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Clock className="w-3 h-3" />
                <span>Updated {formatDate(project.updatedAt)}</span>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleOpenProject(project)}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-3 rounded text-sm font-medium transition-colors flex items-center justify-center space-x-1"
              >
                <Play className="w-4 h-4" />
                <span>Open</span>
              </button>
              
              <button className="p-2 text-gray-400 hover:text-white border border-gray-600 hover:border-gray-500 rounded transition-colors">
                <MoreVertical className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )

  const renderListView = () => (
    <div className="space-y-2">
      {filteredProjects.map((project) => (
        <div key={project.id} className="bg-gray-800 rounded-lg border border-gray-700 p-4 hover:border-gray-600 transition-colors">
          <div className="flex items-center space-x-4">
            <div className={`w-10 h-10 rounded-lg ${getProjectTypeColor(project.type)} flex items-center justify-center flex-shrink-0`}>
              <FolderOpen className="w-5 h-5 text-white" />
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-white truncate">{project.name}</h3>
              <p className="text-sm text-gray-400 truncate">{project.description || 'No description'}</p>
            </div>

            <div className="flex items-center space-x-3">
              <span className={`px-2 py-1 rounded text-xs font-medium text-white ${getProjectTypeColor(project.type)}`}>
                {project.type}
              </span>
              
              <span className={`px-2 py-1 rounded text-xs font-medium ${
                project.status === 'running' ? 'bg-green-900 text-green-400' :
                project.status === 'building' ? 'bg-yellow-900 text-yellow-400' :
                project.status === 'error' ? 'bg-red-900 text-red-400' :
                'bg-gray-700 text-gray-400'
              }`}>
                {project.status}
              </span>
              
              <span className="text-xs text-gray-500">
                {project.files?.length || 0} files
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleOpenProject(project)}
                className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded text-sm font-medium transition-colors flex items-center space-x-1"
              >
                <Play className="w-4 h-4" />
                <span>Open</span>
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )

  return (
    <div className="h-screen bg-gray-900 flex">
      {/* Back to main */}
      <div className="w-80 flex-shrink-0 bg-gray-800 border-r border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <button
            onClick={() => navigate('/')}
            className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to LocalRepl</span>
          </button>
          
          <button
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-md transition-colors flex items-center justify-center space-x-2"
            onClick={() => navigate('/create-project')}
          >
            <Plus className="w-4 h-4" />
            <span>New Project</span>
          </button>
        </div>
        
        <div className="p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Your Projects</h2>
          <p className="text-sm text-gray-400">
            Manage and organize your development projects
          </p>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-white">Projects</h1>
              <p className="text-gray-400">{filteredProjects.length} of {projects.length} projects</p>
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'grid' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded transition-colors ${
                  viewMode === 'list' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search projects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-700 border border-gray-600 text-white px-3 py-2 pl-10 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Types</option>
              <option value="web-app">Web Apps</option>
              <option value="desktop-app">Desktop Apps</option>
              <option value="cli">CLI Tools</option>
              <option value="api">APIs</option>
              <option value="library">Libraries</option>
            </select>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {filteredProjects.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-gray-500">
                <FolderOpen className="w-16 h-16 mx-auto mb-4 text-gray-600" />
                <h3 className="text-xl font-medium mb-2">
                  {projects.length === 0 ? 'No projects yet' : 'No projects found'}
                </h3>
                <p className="text-sm mb-6">
                  {projects.length === 0 
                    ? 'Create your first project to get started with LocalRepl'
                    : 'Try adjusting your search or filter criteria'
                  }
                </p>
                {projects.length === 0 && (
                  <button
                    onClick={() => navigate('/create-project')}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded font-medium transition-colors"
                  >
                    Create Your First Project
                  </button>
                )}
              </div>
            </div>
          ) : (
            viewMode === 'grid' ? renderGridView() : renderListView()
          )}
        </div>
      </div>
    </div>
  )
}

export default ProjectManager