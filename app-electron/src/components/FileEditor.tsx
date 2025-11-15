import React, { useState, useCallback } from 'react'
import { 
  FileText, 
  Save, 
  X, 
  MoreHorizontal,
  Copy,
  Download,
  RotateCcw,
  Search,
  CaseSensitive,
  WrapText
} from 'lucide-react'
import MonacoEditor from './MonacoEditor'
import { useAppStore } from '../stores/appStore'

const FileEditor: React.FC = () => {
  const { selectedFile, updateFileContent, currentProject } = useAppStore()
  const [isUnsaved, setIsUnsaved] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [replaceTerm, setReplaceTerm] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [isWrapMode, setIsWrapMode] = useState(true)

  const getLanguageColor = (fileName: string): string => {
    const ext = fileName.split('.').pop()?.toLowerCase()
    switch (ext) {
      case 'js':
      case 'jsx':
      case 'ts':
      case 'tsx':
        return 'text-yellow-400'
      case 'py':
        return 'text-blue-400'
      case 'go':
        return 'text-cyan-400'
      case 'java':
        return 'text-orange-400'
      case 'html':
        return 'text-red-400'
      case 'css':
        return 'text-purple-400'
      case 'json':
        return 'text-green-400'
      case 'md':
        return 'text-pink-400'
      default:
        return 'text-gray-400'
    }
  }

  const handleContentChange = useCallback((newContent: string) => {
    if (selectedFile && newContent !== selectedFile.content) {
      updateFileContent(selectedFile.id, newContent)
      setIsUnsaved(true)
    }
  }, [selectedFile, updateFileContent])

  const handleSave = useCallback(() => {
    if (selectedFile) {
      // In a real implementation, this would save to the backend
      console.log('Saving file:', selectedFile.name)
      setIsUnsaved(false)
      
      // Show success toast
      const toast = document.createElement('div')
      toast.className = 'fixed top-4 right-4 bg-green-600 text-white px-4 py-2 rounded shadow-lg z-50'
      toast.textContent = `File "${selectedFile.name}" saved successfully`
      document.body.appendChild(toast)
      setTimeout(() => {
        document.body.removeChild(toast)
      }, 3000)
    }
  }, [selectedFile])

  const handleClose = useCallback(() => {
    // In a real implementation, this would be handled by the app store
    console.log('Closing file editor')
  }, [])

  const handleCopy = useCallback(() => {
    if (selectedFile?.content) {
      navigator.clipboard.writeText(selectedFile.content)
    }
  }, [selectedFile])

  const handleDownload = useCallback(() => {
    if (selectedFile?.content) {
      const blob = new Blob([selectedFile.content], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = selectedFile.name
      a.click()
      URL.revokeObjectURL(url)
    }
  }, [selectedFile])

  // Don't render anything if no file is selected
  if (!selectedFile) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900 text-gray-500">
        <div className="text-center">
          <FileText className="w-16 h-16 mx-auto mb-4 text-gray-600" />
          <h3 className="text-lg font-medium mb-2">No File Selected</h3>
          <p className="text-sm mb-4">Select a file from the file tree to start editing.</p>
          <div className="flex items-center justify-center space-x-2 text-xs text-gray-600">
            <kbd className="px-2 py-1 bg-gray-800 border border-gray-700 rounded">Ctrl</kbd>
            <span>+</span>
            <kbd className="px-2 py-1 bg-gray-800 border border-gray-700 rounded">Shift</kbd>
            <span>+</span>
            <kbd className="px-2 py-1 bg-gray-800 border border-gray-700 rounded">E</kbd>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-gray-900 border-l border-gray-700">
      {/* File Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-800 border-b border-gray-700">
        <div className="flex items-center space-x-3">
          <FileText className={`w-4 h-4 ${getLanguageColor(selectedFile.name)}`} />
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-white font-medium">{selectedFile.name}</span>
              {isUnsaved && (
                <span className="text-xs bg-orange-600 text-white px-2 py-1 rounded">Unsaved</span>
              )}
            </div>
            <div className="flex items-center space-x-2 text-xs text-gray-400">
              <span>{selectedFile.path}</span>
              <span>•</span>
              <span>{selectedFile.size} bytes</span>
              <span>•</span>
              <span>{new Date(selectedFile.updatedAt).toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* File Actions */}
        <div className="flex items-center space-x-1">
          <button
            onClick={handleCopy}
            className="p-1 text-gray-400 hover:text-white transition-colors"
            title="Copy to clipboard"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            onClick={handleDownload}
            className="p-1 text-gray-400 hover:text-white transition-colors"
            title="Download file"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowSearch(!showSearch)}
            className={`p-1 transition-colors ${
              showSearch ? 'text-blue-400' : 'text-gray-400 hover:text-white'
            }`}
            title="Search"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsWrapMode(!isWrapMode)}
            className={`p-1 transition-colors ${
              isWrapMode ? 'text-blue-400' : 'text-gray-400 hover:text-white'
            }`}
            title="Toggle wrap mode"
          >
            <WrapText className="w-4 h-4" />
          </button>
          <button
            onClick={handleSave}
            disabled={!isUnsaved}
            className={`p-1 transition-colors ${
              isUnsaved 
                ? 'text-green-400 hover:text-green-300' 
                : 'text-gray-600 cursor-not-allowed'
            }`}
            title="Save (Ctrl+S)"
          >
            <Save className="w-4 h-4" />
          </button>
          <button
            onClick={handleClose}
            className="p-1 text-gray-400 hover:text-white transition-colors"
            title="Close editor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search Bar */}
      {showSearch && (
        <div className="flex items-center px-4 py-2 bg-gray-800 border-b border-gray-700">
          <div className="flex items-center space-x-2 flex-1">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 bg-gray-700 border border-gray-600 text-white text-sm px-2 py-1 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <input
              type="text"
              placeholder="Replace..."
              value={replaceTerm}
              onChange={(e) => setReplaceTerm(e.target.value)}
              className="flex-1 bg-gray-700 border border-gray-600 text-white text-sm px-2 py-1 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button className="p-1 text-gray-400 hover:text-white transition-colors">
              <CaseSensitive className="w-4 h-4" />
            </button>
            <button className="px-2 py-1 text-xs text-gray-400 hover:text-white border border-gray-600 hover:border-gray-500 rounded">
              Replace All
            </button>
          </div>
        </div>
      )}

      {/* Monaco Editor */}
      <div className="flex-1 relative">
        <MonacoEditor
          value={selectedFile.content}
          onChange={handleContentChange}
          onSave={handleSave}
          options={{
            wordWrap: isWrapMode ? 'on' : 'off',
            minimap: { enabled: true },
            fontSize: 14,
            lineHeight: 20,
            padding: { top: 10, bottom: 10 },
            scrollBeyondLastLine: false,
            automaticLayout: true
          }}
          height="100%"
          width="100%"
          className="border-0"
        />
        
        {/* Editor Status Bar */}
        <div className="absolute bottom-0 left-0 right-0 bg-gray-800 border-t border-gray-700 px-4 py-1 text-xs text-gray-400">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <span>Language: {selectedFile.language}</span>
              <span>•</span>
              <span>Line ending: LF</span>
              <span>•</span>
              <span>Encoding: UTF-8</span>
            </div>
            <div className="flex items-center space-x-4">
              <span>Ready</span>
              {isUnsaved && (
                <>
                  <span>•</span>
                  <span className="text-orange-400">Unsaved changes</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FileEditor