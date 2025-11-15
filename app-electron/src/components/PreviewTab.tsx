import React, { useState } from 'react'
import { 
  Monitor, 
  ExternalLink, 
  RotateCcw, 
  Maximize, 
  AlertCircle,
  RefreshCw,
  Globe
} from 'lucide-react'
import { useAppStore } from '../stores/appStore'

const PreviewTab: React.FC = () => {
  const { currentProject, isPreviewVisible } = useAppStore()
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [hasError, setHasError] = useState(false)

  const handleRefresh = () => {
    setIsLoading(true)
    setHasError(false)
    
    // Simulate loading
    setTimeout(() => {
      setIsLoading(false)
      // Simulate error sometimes
      if (Math.random() < 0.3) {
        setHasError(true)
      }
    }, 2000)
  }

  const handleOpenExternal = () => {
    if (previewUrl) {
      window.open(previewUrl, '_blank')
    }
  }

  const getPreviewUrl = () => {
    if (currentProject?.port) {
      return `http://localhost:${currentProject.port}`
    }
    return null
  }

  React.useEffect(() => {
    const url = getPreviewUrl()
    setPreviewUrl(url)
    if (url) {
      setHasError(false)
    }
  }, [currentProject?.port])

  if (!currentProject) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center text-gray-500">
          <Monitor className="w-12 h-12 mx-auto mb-4 text-gray-600" />
          <h3 className="text-lg font-medium mb-2">No Project Selected</h3>
          <p className="text-sm">Select a project to see its preview</p>
        </div>
      </div>
    )
  }

  if (!isPreviewVisible) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center text-gray-500">
          <Monitor className="w-12 h-12 mx-auto mb-4 text-gray-600" />
          <h3 className="text-lg font-medium mb-2">Preview Disabled</h3>
          <p className="text-sm">Start your project to enable preview</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex-shrink-0 border-b border-gray-700 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Monitor className="w-5 h-5 text-blue-400" />
            <h3 className="font-medium text-white">Preview</h3>
            {previewUrl && (
              <span className="text-sm text-gray-400">
                {previewUrl}
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleRefresh}
              disabled={isLoading}
              className="p-1 text-gray-400 hover:text-white transition-colors disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={handleOpenExternal}
              disabled={!previewUrl || hasError}
              className="p-1 text-gray-400 hover:text-white transition-colors disabled:opacity-50"
              title="Open in browser"
            >
              <ExternalLink className="w-4 h-4" />
            </button>

            <button
              className="p-1 text-gray-400 hover:text-white transition-colors"
              title="Fullscreen"
            >
              <Maximize className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-white relative">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <RefreshCw className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-2" />
              <p className="text-gray-600">Loading preview...</p>
            </div>
          </div>
        )}

        {hasError && (
          <div className="absolute inset-0 flex items-center justify-center bg-red-50">
            <div className="text-center text-red-600">
              <AlertCircle className="w-12 h-12 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">Failed to Load Preview</h3>
              <p className="text-sm mb-4">
                The application is not running or encountered an error.
              </p>
              <button
                onClick={handleRefresh}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {!isLoading && !hasError && previewUrl ? (
          <iframe
            src={previewUrl}
            className="w-full h-full border-0"
            title="Application Preview"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
            <div className="text-center text-gray-600">
              <Globe className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium mb-2">Start Your Application</h3>
              <p className="text-sm">
                Click the "Run" button in the header to start your application and see the preview here.
              </p>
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
            {currentProject.port && (
              <>
                <span>•</span>
                <span>Port: {currentProject.port}</span>
              </>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            <span className={`flex items-center space-x-1 ${
              hasError ? 'text-red-400' :
              isLoading ? 'text-yellow-400' :
              'text-green-400'
            }`}>
              <div className={`w-2 h-2 rounded-full ${
                hasError ? 'bg-red-400' :
                isLoading ? 'bg-yellow-400 animate-pulse' :
                'bg-green-400'
              }`} />
              <span>
                {hasError ? 'Error' :
                 isLoading ? 'Loading' :
                 'Ready'}
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PreviewTab