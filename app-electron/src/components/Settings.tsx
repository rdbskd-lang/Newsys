import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { 
  ArrowLeft, 
  Save, 
  Eye, 
  EyeOff,
  Key,
  Settings as SettingsIcon,
  Monitor,
  Cpu,
  HardDrive,
  Network,
  Code,
  Zap
} from 'lucide-react'
import { useAppStore } from '../stores/appStore'

const Settings: React.FC = () => {
  const navigate = useNavigate()
  const { settings, updateSettings } = useAppStore()
  const [activeTab, setActiveTab] = useState('general')
  const [showApiKeys, setShowApiKeys] = useState(false)
  const [tempSettings, setTempSettings] = useState(settings)

  const tabs = [
    { id: 'general', label: 'General', icon: SettingsIcon },
    { id: 'editor', label: 'Editor', icon: Code },
    { id: 'ai', label: 'AI Providers', icon: Zap },
    { id: 'sandbox', label: 'Sandbox', icon: Cpu },
    { id: 'security', label: 'Security', icon: Network }
  ]

  const handleSave = () => {
    updateSettings(tempSettings)
    // Show success message
    alert('Settings saved successfully!')
  }

  const handleReset = () => {
    setTempSettings(settings)
  }

  const updateTempSetting = (key: string, value: any) => {
    setTempSettings(prev => ({ ...prev, [key]: value }))
  }

  const renderGeneralSettings = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-white mb-4">Appearance</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Theme</label>
            <select
              value={tempSettings.theme}
              onChange={(e) => updateTempSetting('theme', e.target.value)}
              className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full"
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-medium text-white mb-4">Paths</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Projects Root</label>
            <input
              type="text"
              value={tempSettings.projectsRoot}
              onChange={(e) => updateTempSetting('projectsRoot', e.target.value)}
              className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full"
              placeholder="C:\\Users\\%USERNAME%\\LocalRepl\\projects"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Workspace Root</label>
            <input
              type="text"
              value={tempSettings.workspaceRoot}
              onChange={(e) => updateTempSetting('workspaceRoot', e.target.value)}
              className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full"
              placeholder="C:\\Users\\%USERNAME%\\LocalRepl"
            />
          </div>
        </div>
      </div>
    </div>
  )

  const renderEditorSettings = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-white mb-4">Editor Preferences</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Font Size</label>
            <input
              type="number"
              min="10"
              max="24"
              value={tempSettings.fontSize}
              onChange={(e) => updateTempSetting('fontSize', parseInt(e.target.value))}
              className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Tab Size</label>
            <input
              type="number"
              min="2"
              max="8"
              value={tempSettings.tabSize}
              onChange={(e) => updateTempSetting('tabSize', parseInt(e.target.value))}
              className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full"
            />
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-medium text-white mb-4">Display Options</h3>
        <div className="space-y-3">
          <label className="flex items-center space-x-3">
            <input
              type="checkbox"
              checked={tempSettings.wordWrap}
              onChange={(e) => updateTempSetting('wordWrap', e.target.checked)}
              className="rounded border-gray-600 bg-gray-700"
            />
            <span className="text-gray-300">Word Wrap</span>
          </label>
          <label className="flex items-center space-x-3">
            <input
              type="checkbox"
              checked={tempSettings.minimap}
              onChange={(e) => updateTempSetting('minimap', e.target.checked)}
              className="rounded border-gray-600 bg-gray-700"
            />
            <span className="text-gray-300">Show Minimap</span>
          </label>
          <label className="flex items-center space-x-3">
            <input
              type="checkbox"
              checked={tempSettings.lineNumbers}
              onChange={(e) => updateTempSetting('lineNumbers', e.target.checked)}
              className="rounded border-gray-600 bg-gray-700"
            />
            <span className="text-gray-300">Show Line Numbers</span>
          </label>
        </div>
      </div>
    </div>
  )

  const renderAISettings = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-white mb-4">AI Provider Configuration</h3>
        <p className="text-sm text-gray-400 mb-4">
          Configure your AI providers for code generation and assistance.
        </p>
      </div>

      <div>
        <h4 className="text-md font-medium text-gray-300 mb-3">Preferred Provider</h4>
        <select
          value={tempSettings.preferredProvider}
          onChange={(e) => updateTempSetting('preferredProvider', e.target.value)}
          className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full mb-4"
        >
          <option value="openai">OpenAI GPT</option>
          <option value="gemini">Google Gemini</option>
          <option value="cohere">Cohere</option>
        </select>
      </div>

      <div>
        <h4 className="text-md font-medium text-gray-300 mb-3">OpenAI API Key</h4>
        <div className="relative">
          <input
            type={showApiKeys ? 'text' : 'password'}
            value={tempSettings.openaiApiKey || ''}
            onChange={(e) => updateTempSetting('openaiApiKey', e.target.value)}
            className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full pr-10"
            placeholder="sk-..."
          />
          <button
            type="button"
            onClick={() => setShowApiKeys(!showApiKeys)}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
          >
            {showApiKeys ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div>
        <h4 className="text-md font-medium text-gray-300 mb-3">Gemini API Key</h4>
        <input
          type={showApiKeys ? 'text' : 'password'}
          value={tempSettings.geminiApiKey || ''}
          onChange={(e) => updateTempSetting('geminiApiKey', e.target.value)}
          className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full"
          placeholder="AIza..."
        />
      </div>

      <div>
        <h4 className="text-md font-medium text-gray-300 mb-3">Cohere API Key</h4>
        <input
          type={showApiKeys ? 'text' : 'password'}
          value={tempSettings.cohereApiKey || ''}
          onChange={(e) => updateTempSetting('cohereApiKey', e.target.value)}
          className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full"
          placeholder="..."
        />
      </div>

      <div>
        <h4 className="text-md font-medium text-gray-300 mb-3">Model Parameters</h4>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Max Tokens</label>
            <input
              type="number"
              min="512"
              max="4096"
              value={tempSettings.maxTokens}
              onChange={(e) => updateTempSetting('maxTokens', parseInt(e.target.value))}
              className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Temperature</label>
            <input
              type="number"
              min="0"
              max="2"
              step="0.1"
              value={tempSettings.temperature}
              onChange={(e) => updateTempSetting('temperature', parseFloat(e.target.value))}
              className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full"
            />
          </div>
        </div>
      </div>
    </div>
  )

  const renderSandboxSettings = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-white mb-4">Resource Limits</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">CPU Shares</label>
            <input
              type="number"
              min="256"
              max="4096"
              value={tempSettings.cpuLimit}
              onChange={(e) => updateTempSetting('cpuLimit', parseInt(e.target.value))}
              className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full"
            />
            <p className="text-xs text-gray-500 mt-1">CPU shares for each sandbox container</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Memory Limit (MB)</label>
            <input
              type="number"
              min="512"
              max="8192"
              value={tempSettings.memoryLimit}
              onChange={(e) => updateTempSetting('memoryLimit', parseInt(e.target.value))}
              className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full"
            />
            <p className="text-xs text-gray-500 mt-1">Memory limit for each sandbox container</p>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-medium text-white mb-4">Network Access</h3>
        <label className="flex items-center space-x-3">
          <input
            type="checkbox"
            checked={tempSettings.allowNetworkAccess}
            onChange={(e) => updateTempSetting('allowNetworkAccess', e.target.checked)}
            className="rounded border-gray-600 bg-gray-700"
          />
          <div>
            <span className="text-gray-300">Allow network access from sandboxes</span>
            <p className="text-xs text-gray-500">Enable if your projects need to access external APIs or services</p>
          </div>
        </label>
      </div>
    </div>
  )

  const renderSecuritySettings = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-white mb-4">Security Options</h3>
        <div className="space-y-4">
          <div>
            <label className="flex items-center space-x-3">
              <input
                type="checkbox"
                checked={settings.allowNetworkAccess}
                disabled
                className="rounded border-gray-600 bg-gray-700 opacity-50"
              />
              <div>
                <span className="text-gray-300">Enable remote access</span>
                <p className="text-xs text-gray-500">Allow external access to LocalRepl (disabled by default)</p>
              </div>
            </label>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-medium text-white mb-4">Data Privacy</h3>
        <div className="space-y-3">
          <p className="text-sm text-gray-400">
            All data is stored locally on your device. No data is sent to external servers except:
          </p>
          <ul className="text-sm text-gray-400 ml-4 space-y-1">
            <li>• AI API calls (if API keys are configured)</li>
            <li>• Package manager requests for dependencies</li>
          </ul>
        </div>
      </div>

      <div>
        <h3 className="text-lg font-medium text-white mb-4">File Extensions</h3>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Allowed Extensions</label>
          <textarea
            value=".js,.ts,.jsx,.tsx,.py,.go,.java,.html,.css,.json,.md,.yml,.yaml"
            readOnly
            className="bg-gray-700 border border-gray-600 text-white px-3 py-2 rounded w-full text-sm"
            rows={3}
          />
        </div>
      </div>
    </div>
  )

  const renderTabContent = () => {
    switch (activeTab) {
      case 'general':
        return renderGeneralSettings()
      case 'editor':
        return renderEditorSettings()
      case 'ai':
        return renderAISettings()
      case 'sandbox':
        return renderSandboxSettings()
      case 'security':
        return renderSecuritySettings()
      default:
        return renderGeneralSettings()
    }
  }

  return (
    <div className="h-screen bg-gray-900 flex">
      {/* Sidebar */}
      <div className="w-80 flex-shrink-0 bg-gray-800 border-r border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <button
            onClick={() => navigate('/')}
            className="flex items-center space-x-2 text-gray-400 hover:text-white transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to LocalRepl</span>
          </button>
          
          <h2 className="text-xl font-bold text-white">Settings</h2>
        </div>
        
        <nav className="p-6">
          <ul className="space-y-2">
            {tabs.map((tab) => {
              const Icon = tab.icon
              return (
                <li key={tab.id}>
                  <button
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center space-x-3 px-3 py-2 rounded text-left transition-colors ${
                      activeTab === tab.id
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{tab.label}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col">
        <div className="border-b border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-white">
              {tabs.find(tab => tab.id === activeTab)?.label} Settings
            </h1>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={handleReset}
                className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
              >
                Reset
              </button>
              <button
                onClick={handleSave}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded font-medium transition-colors flex items-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6">
          {renderTabContent()}
        </div>
      </div>
    </div>
  )
}

export default Settings