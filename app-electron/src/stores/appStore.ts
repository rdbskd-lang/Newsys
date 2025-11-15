import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export interface Project {
  id: string
  name: string
  type: 'web-app' | 'desktop-app' | 'cli' | 'api' | 'library'
  description?: string
  createdAt: Date
  updatedAt: Date
  files: ProjectFile[]
  settings: ProjectSettings
  status: 'idle' | 'running' | 'building' | 'error'
  port?: number
  sandboxId?: string
}

export interface ProjectFile {
  id: string
  name: string
  path: string
  content: string
  language: string
  size: number
  createdAt: Date
  updatedAt: Date
  isDirectory: boolean
  children?: ProjectFile[]
}

export interface ProjectSettings {
  runtime: 'node' | 'python' | 'go' | 'java' | 'rust'
  framework?: string
  dependencies: string[]
  buildCommand: string
  runCommand: string
  previewPort?: number
  environment: Record<string, string>
}

export interface AgentMessage {
  id: string
  type: 'user' | 'agent' | 'system' | 'error'
  content: string
  timestamp: Date
  artifacts?: AgentArtifact[]
  metadata?: Record<string, any>
}

export interface AgentArtifact {
  id: string
  type: 'file' | 'image' | 'url' | 'code' | 'log'
  name: string
  content: any
  metadata?: Record<string, any>
}

export interface AgentPlan {
  id: string
  title: string
  description: string
  steps: AgentStep[]
  status: 'pending' | 'running' | 'completed' | 'failed'
  createdAt: Date
  updatedAt: Date
}

export interface AgentStep {
  id: string
  type: 'create_file' | 'modify_file' | 'run_command' | 'install_deps' | 'test'
  title: string
  description: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  result?: any
  error?: string
  artifacts?: AgentArtifact[]
}

export interface ConsoleEntry {
  id: string
  type: 'stdout' | 'stderr' | 'info' | 'warning' | 'error'
  content: string
  timestamp: Date
  source?: string
}

export interface AppState {
  // Loading and initialization
  isLoading: boolean
  isConnected: boolean
  
  // Projects
  projects: Project[]
  currentProject: Project | null
  selectedFile: ProjectFile | null
  
  // Agent
  agentMode: 'plan' | 'build' | 'edit'
  isAgentRunning: boolean
  agentMessages: AgentMessage[]
  currentPlan: AgentPlan | null
  agentHistory: AgentPlan[]
  
  // Console
  consoleEntries: ConsoleEntry[]
  
  // UI State
  activeTab: 'console' | 'preview' | 'files'
  isPreviewVisible: boolean
  isFileTreeVisible: boolean
  
  // Settings
  settings: {
    theme: 'dark' | 'light'
    fontSize: number
    tabSize: number
    wordWrap: boolean
    minimap: boolean
    lineNumbers: boolean
    
    // AI Settings
    openaiApiKey?: string
    geminiApiKey?: string
    cohereApiKey?: string
    preferredProvider: 'openai' | 'gemini' | 'cohere'
    maxTokens: number
    temperature: number
    
    // Sandbox Settings
    cpuLimit: number
    memoryLimit: number
    allowNetworkAccess: boolean
    
    // Paths
    projectsRoot: string
    workspaceRoot: string
  }
}

interface AppActions {
  // Loading
  setLoading: (loading: boolean) => void
  setConnected: (connected: boolean) => void
  
  // Projects
  setProjects: (projects: Project[]) => void
  addProject: (project: Project) => void
  updateProject: (id: string, updates: Partial<Project>) => void
  deleteProject: (id: string) => void
  setCurrentProject: (project: Project | null) => void
  
  // Files
  setSelectedFile: (file: ProjectFile | null) => void
  updateFile: (projectId: string, filePath: string, content: string) => void
  addFile: (projectId: string, file: ProjectFile) => void
  deleteFile: (projectId: string, filePath: string) => void
  
  // Agent
  setAgentMode: (mode: 'plan' | 'build' | 'edit') => void
  setAgentRunning: (running: boolean) => void
  addAgentMessage: (message: AgentMessage) => void
  clearAgentMessages: () => void
  setCurrentPlan: (plan: AgentPlan | null) => void
  updateAgentPlan: (planId: string, updates: Partial<AgentPlan>) => void
  
  // Console
  addConsoleEntry: (entry: ConsoleEntry) => void
  clearConsole: () => void
  
  // UI
  setActiveTab: (tab: 'console' | 'preview' | 'files') => void
  setPreviewVisible: (visible: boolean) => void
  setFileTreeVisible: (visible: boolean) => void
  
  // Settings
  updateSettings: (settings: Partial<AppState['settings']>) => void
}

export const useAppStore = create<AppState & AppActions>()(
  devtools(
    (set, get) => ({
      // Initial state
      isLoading: true,
      isConnected: false,
      
      projects: [],
      currentProject: null,
      selectedFile: null,
      
      agentMode: 'build',
      isAgentRunning: false,
      agentMessages: [],
      currentPlan: null,
      agentHistory: [],
      
      consoleEntries: [],
      
      activeTab: 'console',
      isPreviewVisible: false,
      isFileTreeVisible: true,
      
      settings: {
        theme: 'dark',
        fontSize: 14,
        tabSize: 2,
        wordWrap: true,
        minimap: true,
        lineNumbers: true,
        preferredProvider: 'openai',
        maxTokens: 2048,
        temperature: 0.7,
        cpuLimit: 1024,
        memoryLimit: 2048,
        allowNetworkAccess: false,
        projectsRoot: '',
        workspaceRoot: ''
      },

      // Actions
      setLoading: (loading) => set({ isLoading: loading }),
      setConnected: (connected) => set({ isConnected: connected }),
      
      setProjects: (projects) => set({ projects }),
      addProject: (project) => set((state) => ({ 
        projects: [...state.projects, project] 
      })),
      updateProject: (id, updates) => set((state) => ({
        projects: state.projects.map(p => 
          p.id === id ? { ...p, ...updates } : p
        ),
        currentProject: state.currentProject?.id === id 
          ? { ...state.currentProject, ...updates }
          : state.currentProject
      })),
      deleteProject: (id) => set((state) => ({
        projects: state.projects.filter(p => p.id !== id),
        currentProject: state.currentProject?.id === id ? null : state.currentProject
      })),
      setCurrentProject: (project) => set({ currentProject: project }),
      
      setSelectedFile: (file) => set({ selectedFile: file }),
      updateFileContent: (fileId, content) => set((state) => ({
        selectedFile: state.selectedFile?.id === fileId 
          ? { ...state.selectedFile, content, updatedAt: new Date() }
          : state.selectedFile,
        projects: state.projects.map(p => ({
          ...p,
          files: p.files.map(f => 
            f.id === fileId 
              ? { ...f, content, updatedAt: new Date() }
              : f
          )
        })),
        currentProject: state.currentProject ? {
          ...state.currentProject,
          files: state.currentProject.files.map(f => 
            f.id === fileId 
              ? { ...f, content, updatedAt: new Date() }
              : f
          )
        } : null
      })),
      updateFile: (projectId, filePath, content) => set((state) => ({
        projects: state.projects.map(p => {
          if (p.id !== projectId) return p
          const updatedFiles = p.files.map(f => 
            f.path === filePath 
              ? { ...f, content, updatedAt: new Date() }
              : f
          )
          return { ...p, files: updatedFiles, updatedAt: new Date() }
        })
      })),
      addFile: (projectId, file) => set((state) => ({
        projects: state.projects.map(p => 
          p.id === projectId 
            ? { ...p, files: [...p.files, file] }
            : p
        )
      })),
      deleteFile: (projectId, filePath) => set((state) => ({
        projects: state.projects.map(p => 
          p.id === projectId
            ? { ...p, files: p.files.filter(f => f.path !== filePath) }
            : p
        )
      })),
      
      setAgentMode: (mode) => set({ agentMode: mode }),
      setAgentRunning: (running) => set({ isAgentRunning: running }),
      addAgentMessage: (message) => set((state) => ({
        agentMessages: [...state.agentMessages, message]
      })),
      clearAgentMessages: () => set({ agentMessages: [] }),
      setCurrentPlan: (plan) => set({ currentPlan: plan }),
      updateAgentPlan: (planId, updates) => set((state) => ({
        currentPlan: state.currentPlan?.id === planId 
          ? { ...state.currentPlan, ...updates }
          : state.currentPlan
      })),
      
      addConsoleEntry: (entry) => set((state) => ({
        consoleEntries: [...state.consoleEntries, entry]
      })),
      clearConsole: () => set({ consoleEntries: [] }),
      
      setActiveTab: (tab) => set({ activeTab: tab }),
      setPreviewVisible: (visible) => set({ isPreviewVisible: visible }),
      setFileTreeVisible: (visible) => set({ isFileTreeVisible: visible }),
      
      updateSettings: (settings) => set((state) => ({
        settings: { ...state.settings, ...settings }
      }))
    }),
    {
      name: 'localrepl-app-store'
    }
  )
)