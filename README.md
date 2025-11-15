# LocalRepl - AI-Powered Local Development Environment

🚀 **LocalRepl** is a desktop application that replicates the collaborative programming features of Replit, but designed for single-user local development on Windows. It combines an advanced code editor, AI-powered development assistance, and sandboxed execution environments for multiple programming languages.

![LocalRepl Screenshot](docs/images/screenshot.png)

## ✨ Features

### 🎯 Core Functionality
- **Multi-Language Support**: Node.js/TypeScript, Python, Go, Java
- **Advanced Code Editor**: Monaco Editor with LSP support
- **AI-Powered Development**: Intelligent code generation, completion, and assistance
- **Sandboxed Execution**: Docker-based isolated environments with resource limits
- **Real-time Collaboration**: Live agent conversations and progress tracking

### 🖥️ User Interface
- **Three-Column Layout**: Projects sidebar, Agent chat, Console/Preview panel
- **Dark Theme**: Modern, developer-friendly interface
- **Integrated Terminal**: Built-in console with real-time output
- **Live Preview**: In-app browser preview for web applications
- **File Explorer**: Project file management with syntax highlighting

### 🤖 AI Integration
- **Multiple Providers**: OpenAI GPT, Google Gemini, Cohere support
- **Fallback System**: Automatic failover between AI providers
- **Smart Code Generation**: Context-aware code completion and generation
- **Test Generation**: Automated unit test creation
- **Code Explanation**: Intelligent code analysis and documentation

### 🔒 Security & Isolation
- **Docker Sandboxing**: Complete container isolation for each project
- **Resource Limits**: Configurable CPU and memory constraints
- **Local Storage**: All data stays on your machine
- **Network Control**: Toggleable external network access

## 🛠️ Installation

### Prerequisites

1. **Windows 10/11** with WSL2 enabled
2. **Docker Desktop** configured for WSL2 backend
3. **Node.js** 18+ and npm
4. **PostgreSQL** 13+ (or use Docker)

### Quick Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd localrepl
   ```

2. **Make scripts executable**
   ```bash
   chmod +x scripts/*.sh
   ```

3. **Run the setup script**
   ```bash
   ./scripts/setup-dev.sh
   ```

4. **Start the development environment**
   ```bash
   npm run dev
   ```

### Manual Installation

1. **Install dependencies**
   ```bash
   npm run install:all
   ```

2. **Setup database**
   ```bash
   docker-compose up -d postgres redis
   cd backend && npm run db:push && npm run db:seed
   ```

3. **Build sandbox images**
   ```bash
   docker-compose -f sandbox-images/docker-compose.yml build
   ```

4. **Start services**
   ```bash
   npm run dev:backend &    # Backend API
   npm run dev:electron &   # Desktop App
   npm run dev:agent &      # Agent Worker
   ```

## 🎮 Usage

### Creating Your First Project

1. **Launch LocalRepl** desktop application
2. **Click "Create App"** in the left sidebar
3. **Choose project type**:
   - Web App (React/Vue/Angular)
   - Desktop App (Electron/Tauri)
   - CLI Tool
   - API Server
   - Library/Package

4. **Describe your project** in natural language
5. **Select AI mode** (Plan/Build/Edit)
6. **Let AI assist** with development

### Using the AI Agent

The AI agent operates in three modes:

- **Plan Mode**: Analyzes requirements and creates detailed development plans
- **Build Mode**: Generates code, creates files, and runs applications
- **Edit Mode**: Modifies existing code with targeted improvements

### Example Interactions

```
User: "Create a landing page for a premium hat store with gallery and product details"

Agent Response:
I'll create a modern, luxury e-commerce landing page for your hat store. Here's my plan:

1. Set up React project structure
2. Create responsive layout with header/footer
3. Build hero section with premium branding
4. Implement product gallery component
5. Add product detail modal
6. Style with luxury color scheme
7. Add smooth animations and interactions

Starting with project setup...
```

### File Management

- **Browse files** in the right panel (Files tab)
- **Edit code** with Monaco Editor integration
- **Save changes** automatically synced to filesystem
- **Preview changes** in real-time browser view

### Running Applications

1. **Select project** from sidebar
2. **Click "Run"** button in console panel
3. **View output** in real-time terminal
4. **Preview application** in integrated browser
5. **Debug issues** with comprehensive error logging

## 🔧 Configuration

### Environment Variables

Copy `.env.example` to `.env` and configure:

```env
# AI Provider API Keys
OPENAI_API_KEY=your_openai_key_here
GEMINI_API_KEY=your_gemini_key_here
COHERE_API_KEY=your_cohere_key_here

# Database Configuration
POSTGRES_URL=postgresql://localrepl:password@localhost:5432/localrepl

# Resource Limits
DEFAULT_CPU_SHARES=1024
DEFAULT_MEMORY_LIMIT_MB=2048
MAX_AUTONOMY_MINUTES=120
```

### AI Provider Setup

1. **OpenAI GPT**:
   - Get API key from [OpenAI Platform](https://platform.openai.com/)
   - Add to `OPENAI_API_KEY` environment variable
   - Supports GPT-4, GPT-3.5-turbo

2. **Google Gemini**:
   - Get API key from [Google AI Studio](https://makersuite.google.com/)
   - Add to `GEMINI_API_KEY` environment variable
   - Supports Gemini Pro, Gemini Pro Vision

3. **Cohere**:
   - Get API key from [Cohere Platform](https://cohere.ai/)
   - Add to `COHERE_API_KEY` environment variable
   - Supports Command models

### Resource Configuration

Adjust sandbox resource limits in Settings:

- **CPU Shares**: 256-4096 (default: 1024)
- **Memory Limit**: 512-8192 MB (default: 2048)
- **Network Access**: Enable/disable external connections
- **Autonomy Level**: Control AI agent independence

## 📁 Project Structure

```
localrepl/
├── app-electron/          # Electron desktop application
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── stores/        # Zustand state management
│   │   ├── hooks/         # Custom React hooks
│   │   └── main.ts        # Electron main process
│   └── package.json
├── backend/               # Node.js API server
│   ├── src/
│   │   ├── routes/        # Express routes
│   │   ├── services/      # Business logic services
│   │   ├── middleware/    # Express middleware
│   │   ├── websocket/     # Socket.io handlers
│   │   └── index.ts       # Server entry point
│   ├── prisma/
│   │   └── schema.prisma  # Database schema
│   └── package.json
├── agent-worker/          # AI agent worker
│   ├── src/
│   │   ├── agent/         # Agent logic
│   │   ├── planners/      # Task planners
│   │   └── executors/     # Task executors
│   └── package.json
├── sandbox-images/        # Docker runtime images
│   ├── Dockerfile.node    # Node.js runtime
│   ├── Dockerfile.python  # Python runtime
│   ├── Dockerfile.go      # Go runtime
│   └── Dockerfile.java    # Java runtime
├── scripts/               # Setup and utility scripts
│   ├── setup-dev.sh       # Development setup
│   ├── start-dev.sh       # Start development
│   └── stop-dev.sh        # Stop development
├── projects/              # User projects directory
├── logs/                  # Application logs
└── docs/                  # Documentation
```

## 🎨 UI Components

### Three-Column Layout

1. **Left Sidebar**: Projects list, tools, account info
2. **Center Panel**: AI agent chat and conversation
3. **Right Panel**: Console, Preview, Files tabs

### Key Components

- **ChatPanel**: Real-time AI conversation interface
- **AgentInput**: Command input with mode switching
- **ConsolePanel**: Terminal output and application logs
- **PreviewPanel**: Live application preview
- **FilesPanel**: Project file explorer and editor
- **MonacoEditor**: Advanced code editing with syntax highlighting

## 🔌 API Documentation

### REST Endpoints

- **Projects**: `/api/projects` - CRUD operations
- **Files**: `/api/files` - File management
- **Agent**: `/api/agent` - AI agent interactions
- **AI**: `/api/ai` - AI provider requests
- **Sandbox**: `/api/sandbox` - Container management

### WebSocket Events

- **agent-command**: Send commands to AI agent
- **sandbox-event**: Sandbox container events
- **file-event**: File system changes
- **console-stream**: Real-time terminal output

### Example API Usage

```javascript
// Create new project
const project = await fetch('/api/projects', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'My App',
    type: 'web_app',
    description: 'A modern web application'
  })
});

// Get agent completion
const completion = await fetch('/api/ai/completion', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    provider: 'openai',
    model: 'gpt-4',
    prompt: 'Create a React component for a button'
  })
});
```

## 🧪 Testing

### Unit Tests
```bash
npm run test:unit
```

### Integration Tests
```bash
npm run test:integration
```

### End-to-End Tests
```bash
npm run test:e2e
```

## 📦 Building for Production

### Desktop Application
```bash
cd app-electron
npm run package
```

This creates installers for:
- Windows: `.exe` installer
- macOS: `.dmg` application
- Linux: `.AppImage` application

### Docker Images
```bash
docker-compose -f sandbox-images/docker-compose.yml build
```

## 🤝 Contributing

1. **Fork the repository**
2. **Create feature branch**: `git checkout -b feature/amazing-feature`
3. **Commit changes**: `git commit -m 'Add amazing feature'`
4. **Push to branch**: `git push origin feature/amazing-feature`
5. **Open Pull Request**

### Development Guidelines

- **TypeScript**: Use TypeScript for all new code
- **Testing**: Write tests for new features
- **Documentation**: Update README and code comments
- **Code Style**: Follow ESLint configuration
- **Commits**: Use conventional commit format

## 🐛 Troubleshooting

### Common Issues

**Docker not running**:
```bash
# Enable Docker Desktop and WSL2 integration
# Restart Docker service
sudo service docker start
```

**Port already in use**:
```bash
# Kill process using port
lsof -ti:3000 | xargs kill -9
```

**Database connection failed**:
```bash
# Reset database
docker-compose down
docker-compose up -d postgres
```

**AI API errors**:
- Check API key configuration
- Verify internet connection
- Check provider status

### Logs

View application logs:
```bash
npm run logs
```

Or check specific log files:
- Backend: `logs/backend.log`
- Agent: `logs/agent.log`
- Sandbox: `logs/sandbox.log`

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Monaco Editor**: Microsoft's code editor component
- **Electron**: Cross-platform desktop applications
- **Prisma**: Type-safe database client
- **Docker**: Container platform
- **Tailwind CSS**: Utility-first CSS framework
- **React**: User interface library

## 📞 Support

- **Documentation**: Check the `/docs` directory
- **Issues**: Report bugs on GitHub Issues
- **Discussions**: Join our community discussions
- **Email**: support@localrepl.dev

---

**Built with ❤️ by MiniMax Agent**

*LocalRepl - Bringing AI-powered development to your local machine*