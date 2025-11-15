import React, { useEffect, useRef } from 'react'
import { Terminal, AlertCircle, Clock } from 'lucide-react'
import { useAppStore } from '../stores/appStore'
import { formatDistanceToNow } from 'date-fns'

const ConsoleTab: React.FC = () => {
  const { consoleEntries } = useAppStore()
  const consoleRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight
    }
  }, [consoleEntries])

  const getEntryIcon = (type: string) => {
    switch (type) {
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-400" />
      case 'warning':
        return <AlertCircle className="w-4 h-4 text-yellow-400" />
      case 'info':
        return <Terminal className="w-4 h-4 text-blue-400" />
      default:
        return <Terminal className="w-4 h-4 text-green-400" />
    }
  }

  const getEntryStyle = (type: string) => {
    switch (type) {
      case 'error':
        return 'text-red-400 bg-red-900/20'
      case 'warning':
        return 'text-yellow-400 bg-yellow-900/20'
      case 'info':
        return 'text-blue-400 bg-blue-900/20'
      default:
        return 'text-green-400 bg-green-900/20'
    }
  }

  const formatTimestamp = (date: Date) => {
    return formatDistanceToNow(new Date(date), { addSuffix: true })
  }

  return (
    <div className="h-full flex flex-col">
      <div className="flex-shrink-0 border-b border-gray-700 p-3">
        <div className="flex items-center space-x-2">
          <Terminal className="w-5 h-5 text-green-400" />
          <h3 className="font-medium text-white">Terminal</h3>
          <span className="text-sm text-gray-400">
            ({consoleEntries.length} entries)
          </span>
        </div>
      </div>

      <div 
        ref={consoleRef}
        className="flex-1 overflow-auto bg-black font-mono text-sm p-3"
      >
        {consoleEntries.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <Terminal className="w-8 h-8 mx-auto mb-2 text-gray-600" />
              <p>No console output yet.</p>
              <p className="text-xs">Run a command or start your project to see output here.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            {consoleEntries.map((entry) => (
              <div key={entry.id} className={`flex items-start space-x-2 p-1 rounded ${getEntryStyle(entry.type)}`}>
                <div className="flex-shrink-0 mt-0.5">
                  {getEntryIcon(entry.type)}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    {entry.source && (
                      <span className="text-xs text-gray-500 font-medium">
                        {entry.source}:
                      </span>
                    )}
                    <span className="text-xs text-gray-600 flex items-center">
                      <Clock className="w-3 h-3 mr-1" />
                      {formatTimestamp(entry.timestamp)}
                    </span>
                  </div>
                  
                  <pre className="whitespace-pre-wrap break-words text-xs">
                    {entry.content}
                  </pre>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex-shrink-0 border-t border-gray-700 p-2">
        <div className="flex items-center space-x-2 text-xs text-gray-500">
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-green-400 rounded-full" />
            <span>stdout</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-red-400 rounded-full" />
            <span>stderr</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-2 h-2 bg-yellow-400 rounded-full" />
            <span>warnings</span>
          </div>
          <div className="flex-1" />
          <span>Press Ctrl+C to clear</span>
        </div>
      </div>
    </div>
  )
}

export default ConsoleTab