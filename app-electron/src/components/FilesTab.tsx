import React, { useState } from 'react'
import { 
  FolderTree, 
  File, 
  FileText, 
  Code, 
  Image, 
  Plus, 
  MoreHorizontal,
  Search,
  FolderPlus,
  FilePlus
} from 'lucide-react'
import { useAppStore } from '../stores/appStore'

const FilesTab: React.FC = () => {
  const { currentProject, selectedFile, setSelectedFile } = useAppStore()
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set())

  const getFileIcon = (fileName: string, isDirectory: boolean = false) => {
    if (isDirectory) {
      return <FolderTree className="w-4 h-4 text-blue-400" />
    }

    const ext = fileName.split('.').pop()?.toLowerCase()
    
    switch (ext) {
      case 'js':
      case 'jsx':
      case 'ts':
      case 'tsx':
      case 'py':
      case 'go':
      case 'java':
        return <Code className="w-4 h-4 text-green-400" />
      case 'json':
      case 'yml':
      case 'yaml':
        return <FileText className="w-4 h-4 text-yellow-400" />
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'gif':
      case 'svg':
        return <Image className="w-4 h-4 text-purple-400" />
      case 'md':
      case 'txt':
        return <FileText className="w-4 h-4 text-gray-400" />
      default:
        return <File className="w-4 h-4 text-gray-400" />
    }
  }

  const toggleFolder = (folderPath: string) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev)
      if (newSet.has(folderPath)) {
        newSet.delete(folderPath)
      } else {
        newSet.add(folderPath)
      }
      return newSet
    })
  }

  const handleFileSelect = (file: any) => {
    setSelectedFile(file)
  }

  const filteredFiles = (files: any[]) => {
    if (!searchQuery) return files
    
    return files.filter(file => 
      file.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      file.path.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }

  const renderFileTree = (files: any[], level = 0) => {
    return filteredFiles(files).map((file) => {
      const isExpanded = expandedFolders.has(file.path)
      const isSelected = selectedFile?.id === file.id

      return (
        <div key={file.id}>
          <div
            className={`flex items-center px-2 py-1 hover:bg-gray-800 cursor-pointer rounded ${
              isSelected ? 'bg-blue-600 text-white' : 'text-gray-300'
            }`}
            style={{ paddingLeft: `${level * 16 + 8}px` }}
            onClick={() => file.isDirectory ? toggleFolder(file.path) : handleFileSelect(file)}
          >
            <div className="flex items-center flex-1 min-w-0">
              {file.isDirectory && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    toggleFolder(file.path)
                  }}
                  className="p-0.5 text-gray-400 hover:text-white mr-1"
                >
                  {isExpanded ? '▼' : '▶'}
                </button>
              )}
              
              <div className="file-icon mr-2">
                {getFileIcon(file.name, file.isDirectory)}
              </div>
              
              <span className="truncate text-sm">{file.name}</span>
              
              {file.size && (
                <span className="text-xs text-gray-500 ml-auto flex-shrink-0">
                  {(file.size / 1024).toFixed(1)}KB
                </span>
              )}
            </div>

            <button className="p-1 text-gray-400 hover:text-white opacity-0 group-hover:opacity-100">
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>

          {file.isDirectory && isExpanded && file.children && (
            <div>
              {renderFileTree(file.children, level + 1)}
            </div>
          )}
        </div>
      )
    })
  }

  if (!currentProject) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center text-gray-500">
          <FolderTree className="w-12 h-12 mx-auto mb-4 text-gray-600" />
          <h3 className="text-lg font-medium mb-2">No Project Selected</h3>
          <p className="text-sm">Select a project to view its files</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex-shrink-0 border-b border-gray-700 p-3">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <FolderTree className="w-5 h-5 text-blue-400" />
            <h3 className="font-medium text-white">Files</h3>
            <span className="text-sm text-gray-400">
              ({currentProject.files?.length || 0} files)
            </span>
          </div>

          <div className="flex items-center space-x-1">
            <button
              className="p-1 text-gray-400 hover:text-white transition-colors"
              title="New Folder"
            >
              <FolderPlus className="w-4 h-4" />
            </button>
            <button
              className="p-1 text-gray-400 hover:text-white transition-colors"
              title="New File"
            >
              <FilePlus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-700 border border-gray-600 text-white text-sm px-3 py-2 pl-10 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        {currentProject.files && currentProject.files.length > 0 ? (
          <div className="group">
            {renderFileTree(currentProject.files)}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <File className="w-12 h-12 mx-auto mb-4 text-gray-600" />
              <h3 className="text-lg font-medium mb-2">No Files</h3>
              <p className="text-sm mb-4">This project doesn't have any files yet.</p>
              <button className="flex items-center space-x-2 mx-auto bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded transition-colors">
                <Plus className="w-4 h-4" />
                <span>Create First File</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex-shrink-0 border-t border-gray-700 p-2">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-4">
            <span>Project: {currentProject.name}</span>
            <span>•</span>
            <span>Type: {currentProject.type}</span>
          </div>
          
          <div className="flex items-center space-x-2">
            <span>Files: {currentProject.files?.length || 0}</span>
            {selectedFile && (
              <>
                <span>•</span>
                <span>Selected: {selectedFile.name}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default FilesTab