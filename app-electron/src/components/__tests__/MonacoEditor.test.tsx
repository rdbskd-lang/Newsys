import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import MonacoEditor from '../components/MonacoEditor'

// Mock Monaco Editor
vi.mock('@monaco-editor/react', () => ({
  default: ({ onChange, options, ...props }: any) => (
    <div data-testid="monaco-editor" {...props}>
      <textarea 
        data-testid="monaco-textarea"
        onChange={(e) => onChange?.(e.target.value)}
        {...options}
      />
    </div>
  )
}))

describe('MonacoEditor', () => {
  const mockOnChange = vi.fn()
  const mockOnSave = vi.fn()

  beforeEach(() => {
    mockOnChange.mockClear()
    mockOnSave.mockClear()
  })

  it('renders with basic props', () => {
    render(
      <MonacoEditor 
        value="console.log('Hello World')"
        onChange={mockOnChange}
        onSave={mockOnSave}
      />
    )
    
    expect(screen.getByTestId('monaco-editor')).toBeInTheDocument()
  })

  it('calls onChange when content changes', async () => {
    render(
      <MonacoEditor 
        value="original content"
        onChange={mockOnChange}
      />
    )
    
    const textarea = screen.getByTestId('monaco-textarea')
    fireEvent.change(textarea, { target: { value: 'new content' } })
    
    await waitFor(() => {
      expect(mockOnChange).toHaveBeenCalledWith('new content')
    })
  })

  it('has correct default options', () => {
    render(
      <MonacoEditor 
        value="test content"
        options={{
          fontSize: 14,
          minimap: { enabled: true }
        }}
      />
    )
    
    const textarea = screen.getByTestId('monaco-textarea')
    expect(textarea).toHaveAttribute('fontSize', '14')
  })

  it('applies custom theme', () => {
    render(
      <MonacoEditor 
        value="test content"
        theme="vs-dark"
      />
    )
    
    expect(screen.getByTestId('monaco-editor')).toBeInTheDocument()
  })

  it('handles readOnly mode', () => {
    render(
      <MonacoEditor 
        value="read only content"
        readOnly={true}
      />
    )
    
    expect(screen.getByTestId('monaco-textarea')).toBeDisabled()
  })

  it('sets correct height and width', () => {
    render(
      <MonacoEditor 
        value="test content"
        height="500px"
        width="100%"
      />
    )
    
    const editor = screen.getByTestId('monaco-editor')
    expect(editor).toHaveAttribute('height', '500px')
    expect(editor).toHaveAttribute('width', '100%')
  })
})

describe('FileEditor', () => {
  const mockUpdateFileContent = vi.fn()
  const mockSelectedFile = {
    id: 'file-1',
    name: 'example.js',
    path: '/src/example.js',
    content: 'console.log("test");',
    language: 'javascript',
    size: 25,
    createdAt: new Date(),
    updatedAt: new Date(),
    isDirectory: false
  }

  // Mock useAppStore
  vi.mock('../stores/appStore', () => ({
    useAppStore: () => ({
      selectedFile: mockSelectedFile,
      updateFileContent: mockUpdateFileContent,
      currentProject: null
    })
  }))

  it('renders file editor when file is selected', () => {
    render(<FileEditor />)
    
    expect(screen.getByText('example.js')).toBeInTheDocument()
  })

  it('shows file metadata correctly', () => {
    render(<FileEditor />)
    
    expect(screen.getByText(/25 bytes/)).toBeInTheDocument()
  })

  it('handles save functionality', async () => {
    render(<FileEditor />)
    
    const saveButton = screen.getByTitle('Save (Ctrl+S)')
    fireEvent.click(saveButton)
    
    await waitFor(() => {
      expect(mockUpdateFileContent).toHaveBeenCalled()
    })
  })

  it('toggles search bar', () => {
    render(<FileEditor />)
    
    const searchButton = screen.getByTitle('Search')
    fireEvent.click(searchButton)
    
    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument()
  })

  it('copies file content to clipboard', async () => {
    // Mock clipboard API
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn()
      }
    })
    
    render(<FileEditor />)
    
    const copyButton = screen.getByTitle('Copy to clipboard')
    fireEvent.click(copyButton)
    
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('console.log("test");')
    })
  })

  it('downloads file content', () => {
    // Mock URL.createObjectURL
    URL.createObjectURL = vi.fn(() => 'mock-url')
    
    render(<FileEditor />)
    
    const downloadButton = screen.getByTitle('Download file')
    fireEvent.click(downloadButton)
    
    expect(URL.createObjectURL).toHaveBeenCalled()
  })

  it('shows loading state when no file is selected', () => {
    const { useAppStore } = require('../stores/appStore')
    vi.mocked(useAppStore).mockReturnValue({
      selectedFile: null,
      updateFileContent: mockUpdateFileContent,
      currentProject: null
    })
    
    render(<FileEditor />)
    
    expect(screen.getByText('No File Selected')).toBeInTheDocument()
    expect(screen.getByText('Select a file from the file tree to start editing.')).toBeInTheDocument()
  })

  it('updates content changes', async () => {
    const newContent = 'console.log("updated");'
    
    render(<FileEditor />)
    
    const textarea = screen.getByTestId('monaco-textarea')
    fireEvent.change(textarea, { target: { value: newContent } })
    
    await waitFor(() => {
      expect(mockUpdateFileContent).toHaveBeenCalledWith('file-1', newContent)
    })
  })

  it('shows unsaved indicator', () => {
    render(<FileEditor />)
    
    // The unsaved indicator should appear when content changes
    const textarea = screen.getByTestId('monaco-textarea')
    fireEvent.change(textarea, { target: { value: 'new content' } })
    
    expect(screen.getByText('Unsaved')).toBeInTheDocument()
  })
})