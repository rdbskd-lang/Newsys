import React, { useEffect, useRef, useState } from 'react'
import Editor, { Monaco } from '@monaco-editor/react'
import * as monaco from 'monaco-editor'
import { useAppStore } from '../stores/appStore'
import { editor } from 'monaco-editor'

// Language mappings
const LANGUAGE_MAP: Record<string, string> = {
  'js': 'javascript',
  'jsx': 'javascript',
  'ts': 'typescript',
  'tsx': 'typescript',
  'py': 'python',
  'go': 'go',
  'java': 'java',
  'json': 'json',
  'html': 'html',
  'css': 'css',
  'scss': 'scss',
  'less': 'less',
  'md': 'markdown',
  'yml': 'yaml',
  'yaml': 'yaml',
  'xml': 'xml',
  'sql': 'sql'
}

interface MonacoEditorProps {
  value?: string
  language?: string
  theme?: 'vs-dark' | 'vs-light' | 'hc-black'
  readOnly?: boolean
  height?: string | number
  width?: string | number
  options?: monaco.editor.IStandaloneEditorConstructionOptions
  onChange?: (value: string) => void
  onSave?: (value: string) => void
  className?: string
}

const MonacoEditor: React.FC<MonacoEditorProps> = ({
  value = '',
  language = 'javascript',
  theme = 'vs-dark',
  readOnly = false,
  height = '400px',
  width = '100%',
  options = {},
  onChange,
  onSave,
  className = ''
}) => {
  const { selectedFile, updateFileContent } = useAppStore()
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  const [editorValue, setEditorValue] = useState(value)

  // Get the language for Monaco based on file extension
  const getLanguageForFile = (fileName: string): string => {
    const ext = fileName.split('.').pop()?.toLowerCase() || ''
    return LANGUAGE_MAP[ext] || 'plaintext'
  }

  // Get the current content (either from props or selected file)
  const getCurrentContent = (): string => {
    if (selectedFile) {
      return selectedFile.content || ''
    }
    return value
  }

  // Get the current language (either from props or selected file)
  const getCurrentLanguage = (): string => {
    if (selectedFile) {
      return getLanguageForFile(selectedFile.name)
    }
    return language
  }

  const handleEditorDidMount = (
    editor: editor.IStandaloneCodeEditor,
    monaco: Monaco
  ) => {
    editorRef.current = editor

    // Configure editor options
    editor.updateOptions({
      fontSize: 14,
      fontFamily: 'Monaco, Menlo, "Ubuntu Mono", Consolas, monospace',
      lineNumbers: 'on',
      minimap: { enabled: true },
      scrollBeyondLastLine: false,
      automaticLayout: true,
      tabSize: 2,
      insertSpaces: true,
      wordWrap: 'on',
      folding: true,
      lineDecorationsWidth: 10,
      lineNumbersMinChars: 3,
      glyphMargin: true,
      contextmenu: true,
      mouseWheelZoom: true,
      cursorBlinking: 'smooth',
      cursorSmoothCaretAnimation: true,
      smoothScrolling: true,
      ...options
    })

    // Add keyboard shortcuts
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      if (onSave) {
        onSave(editor.getValue())
      } else if (selectedFile) {
        updateFileContent(selectedFile.id, editor.getValue())
      }
    })

    // Register custom themes if needed
    monaco.editor.defineTheme('localrepl-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: '', foreground: '#d4d4d4' },
        { token: 'comment', foreground: '#6a9955' },
        { token: 'keyword', foreground: '#569cd6' },
        { token: 'string', foreground: '#ce9178' },
        { token: 'number', foreground: '#b5cea8' },
        { token: 'type', foreground: '#4ec9b0' },
        { token: 'function', foreground: '#dcdcaa' },
      ],
      colors: {
        'editor.background': '#1e1e1e',
        'editor.foreground': '#d4d4d4',
        'editorLineNumber.foreground': '#858585',
        'editor.selectionBackground': '#264f78',
        'editor.inactiveSelectionBackground': '#3a3d41'
      }
    })

    // Set theme
    monaco.editor.setTheme('localrepl-dark')

    console.log('Monaco Editor mounted successfully')
  }

  const handleEditorChange = (newValue: string | undefined) => {
    const value = newValue || ''
    setEditorValue(value)
    
    if (onChange) {
      onChange(value)
    }

    // Auto-save for selected files
    if (selectedFile && !readOnly) {
      updateFileContent(selectedFile.id, value)
    }
  }

  // Update content when selectedFile changes
  useEffect(() => {
    if (selectedFile) {
      const newContent = selectedFile.content || ''
      if (newContent !== editorValue && editorRef.current) {
        editorRef.current.setValue(newContent)
        setEditorValue(newContent)
      }
    }
  }, [selectedFile?.id, selectedFile?.content])

  return (
    <div className={`monaco-editor-container ${className}`}>
      <Editor
        height={height}
        width={width}
        language={getCurrentLanguage()}
        theme="localrepl-dark"
        value={getCurrentContent()}
        options={{
          readOnly,
          ...options
        }}
        onChange={handleEditorChange}
        onMount={handleEditorDidMount}
        loading={
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          </div>
        }
      />
    </div>
  )
}

export default MonacoEditor