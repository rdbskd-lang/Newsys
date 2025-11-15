# LocalRepl Monaco Editor Integration

## Overview

LocalRepl now includes full Monaco Editor integration, providing a professional-grade code editing experience similar to VS Code. The editor supports syntax highlighting, auto-completion, error detection, and themes for multiple programming languages.

## Features

### ✅ Implemented Features

#### 1. **Monaco Editor Integration**
- Full Monaco Editor wrapper component (`MonacoEditor.tsx`)
- React integration with `@monaco-editor/react`
- TypeScript definitions and type safety
- Custom dark theme matching LocalRepl UI

#### 2. **Language Support**
```typescript
const LANGUAGE_MAP: Record<string, string> = {
  'js': 'javascript',  'jsx': 'javascript',
  'ts': 'typescript',  'tsx': 'typescript',
  'py': 'python',      'go': 'go',
  'java': 'java',      'json': 'json',
  'html': 'html',      'css': 'css',
  'scss': 'scss',      'less': 'less',
  'md': 'markdown',    'yml': 'yaml',
  'yaml': 'yaml',      'xml': 'xml',
  'sql': 'sql'
}
```

#### 3. **File Editor Interface**
- **FileEditor.tsx** component for complete file editing experience
- Tab-based interface that appears when files are selected
- File header with metadata, actions, and save status
- Search and replace functionality
- Copy, download, and edit operations

#### 4. **Editor Features**
- **Syntax Highlighting**: Automatic language detection based on file extension
- **Code Completion**: IntelliSense for JavaScript/TypeScript
- **Error Detection**: Real-time syntax and error highlighting
- **Themes**: Custom dark theme and light themes
- **Keyboard Shortcuts**: 
  - `Ctrl+S`: Save file
  - `Ctrl+F`: Search
  - `Ctrl+H`: Search and replace
  - `Ctrl+Z`: Undo
  - `Ctrl+Y`: Redo

#### 5. **Auto-Save Functionality**
- Real-time content synchronization with store
- Visual indicators for unsaved changes
- Automatic file updates in project files

#### 6. **UI Components**
- **File Header**: Filename, language, size, last modified
- **Action Buttons**: Save, Copy, Download, Search, Close
- **Status Bar**: Language info, encoding, line endings
- **Search Bar**: Find and replace functionality

## File Structure

```
app-electron/src/components/
├── MonacoEditor.tsx     # Core Monaco editor wrapper
└── FileEditor.tsx       # Complete file editing interface

app-electron/package.json
├── @monaco-editor/react    # Monaco React wrapper
├── @monaco-editor/loader   # Monaco loader
├── monaco-editor          # Core Monaco editor
└── @types/monaco-editor   # TypeScript definitions
```

## Configuration

### Vite Configuration (`vite.config.ts`)
```typescript
optimizeDeps: {
  include: ['react', 'react-dom', '@monaco-editor/react', 'monaco-editor']
}
define: {
  global: 'globalThis'
}
```

### State Management (`appStore.ts`)
```typescript
interface ProjectFile {
  id: string
  name: string
  path: string
  content: string
  language: string
  // ... other properties
}

// New action added to store
updateFileContent: (fileId: string, content: string) => void
```

## Usage Examples

### Basic Monaco Editor
```tsx
<MonacoEditor
  value={fileContent}
  language="typescript"
  theme="vs-dark"
  onChange={(value) => setContent(value)}
  options={{
    fontSize: 14,
    wordWrap: 'on',
    minimap: { enabled: true }
  }}
/>
```

### With File Editor
```tsx
// The FileEditor component automatically appears when selectedFile is set
<FileEditor />
```

### Language Detection
```typescript
const getLanguageForFile = (fileName: string): string => {
  const ext = fileName.split('.').pop()?.toLowerCase() || ''
  return LANGUAGE_MAP[ext] || 'plaintext'
}
```

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + S` | Save current file |
| `Ctrl + F` | Open search |
| `Ctrl + H` | Open search and replace |
| `Ctrl + Z` | Undo |
| `Ctrl + Y` | Redo |
| `F11` | Toggle fullscreen |
| `Ctrl + D` | Select current line |
| `Ctrl + Shift + K` | Delete current line |
| `Alt + Up/Down` | Move line up/down |

## Theme Customization

### LocalRepl Dark Theme
```typescript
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
```

## Performance Optimizations

1. **Lazy Loading**: Monaco Editor loads only when needed
2. **Worker Loading**: Separate workers for different languages
3. **Memory Management**: Proper cleanup when components unmount
4. **Debounced Updates**: Auto-save is debounced to prevent excessive API calls

## Troubleshooting

### Monaco Editor Not Loading
- Check that `monaco-editor` is in dependencies
- Ensure Vite configuration includes Monaco in `optimizeDeps`
- Verify network connectivity (Monaco loads from CDN)

### Language Server Issues
- For advanced LSP features, additional language servers may be needed
- Current implementation provides basic IntelliSense for JavaScript/TypeScript
- Advanced features like jump-to-definition require additional setup

### Performance Issues
- Large files may cause memory issues
- Consider implementing virtual scrolling for very large files
- Monaco Editor has a built-in performance profiler

## Future Enhancements

### Planned Features
1. **Language Server Protocol (LSP) Integration**
   - Full IntelliSense for all supported languages
   - Jump-to-definition
   - Find references
   - Code formatting

2. **Advanced Editor Features**
   - Multi-cursor editing
   - Code folding
   - Bracket matching
   - Diff viewer

3. **Plugin System**
   - Custom language definitions
   - Theme extensions
   - Editor plugins

4. **Collaboration Features**
   - Real-time collaborative editing
   - Change tracking
   - Comment system

## Dependencies

```json
{
  "@monaco-editor/react": "^4.6.0",
  "@monaco-editor/loader": "^1.4.0",
  "monaco-editor": "^0.44.0",
  "@types/monaco-editor": "^0.44.0"
}
```

## Browser Support

Monaco Editor requires a modern browser with ES6+ support:
- Chrome/Edge 80+
- Firefox 75+
- Safari 13+

## License

Monaco Editor is licensed under MIT. See [Monaco Editor License](https://github.com/microsoft/monaco-editor/blob/main/LICENSE.md) for details.