import { app, BrowserWindow, Menu, ipcMain, shell, dialog } from 'electron';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
import isDev from 'electron-is-dev';
import Store from 'electron-store';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const store = new Store();
let mainWindow: BrowserWindow | null = null;
let backendProcess: any = null;

// Enable live reload for development
if (isDev) {
  require('electron-reload')(__dirname, {
    electron: join(__dirname, '..', 'node_modules', '.bin', 'electron'),
    hardResetMethod: 'exit'
  });
}

const isProduction = process.env.NODE_ENV === 'production';

function createWindow(): void {
  // Create the browser window
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      preload: join(__dirname, 'preload.js')
    },
    icon: join(__dirname, 'assets', 'icon.png'),
    titleBarStyle: 'default',
    show: false
  });

  // Load the app
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    mainWindow.loadFile(join(__dirname, '../dist/index.html'));
  }

  // Show window when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    
    if (isDev) {
      mainWindow?.webContents.openDevTools();
    }
  });

  // Handle window closed
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

// Start backend server
function startBackendServer(): void {
  if (isDev) {
    // In development, backend will be started separately
    return;
  }

  const backendPath = join(__dirname, 'backend', 'dist', 'index.js');
  backendProcess = spawn('node', [backendPath], {
    env: { ...process.env, NODE_ENV: 'production' },
    stdio: 'pipe'
  });

  backendProcess.stdout.on('data', (data) => {
    console.log('Backend:', data.toString());
  });

  backendProcess.stderr.on('data', (data) => {
    console.error('Backend Error:', data.toString());
  });

  backendProcess.on('close', (code) => {
    console.log(`Backend process exited with code ${code}`);
  });
}

// Stop backend server
function stopBackendServer(): void {
  if (backendProcess) {
    backendProcess.kill();
    backendProcess = null;
  }
}

// Create application menu
function createMenu(): void {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: '&File',
      submenu: [
        {
          label: '&New Project',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            mainWindow?.webContents.send('menu-new-project');
          }
        },
        {
          label: '&Open Project',
          accelerator: 'CmdOrCtrl+O',
          click: async () => {
            const result = await dialog.showOpenDialog(mainWindow!, {
              properties: ['openDirectory'],
              title: 'Open LocalRepl Project'
            });
            
            if (!result.canceled) {
              mainWindow?.webContents.send('menu-open-project', result.filePaths[0]);
            }
          }
        },
        { type: 'separator' },
        {
          label: '&Settings',
          accelerator: 'CmdOrCtrl+,',
          click: () => {
            mainWindow?.webContents.send('menu-settings');
          }
        },
        { type: 'separator' },
        {
          label: 'E&xit',
          accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: '&Edit',
      submenu: [
        { label: '&Undo', accelerator: 'CmdOrCtrl+Z', role: 'undo' },
        { label: '&Redo', accelerator: 'Shift+CmdOrCtrl+Z', role: 'redo' },
        { type: 'separator' },
        { label: '&Cut', accelerator: 'CmdOrCtrl+X', role: 'cut' },
        { label: '&Copy', accelerator: 'CmdOrCtrl+C', role: 'copy' },
        { label: '&Paste', accelerator: 'CmdOrCtrl+V', role: 'paste' },
        { label: '&Select All', accelerator: 'CmdOrCtrl+A', role: 'selectall' }
      ]
    },
    {
      label: '&View',
      submenu: [
        { label: '&Reload', accelerator: 'CmdOrCtrl+R', role: 'reload' },
        { label: '&Force Reload', accelerator: 'CmdOrCtrl+Shift+R', role: 'forceReload' },
        { label: '&Toggle Developer Tools', accelerator: 'F12', role: 'toggleDevTools' },
        { type: 'separator' },
        { label: '&Actual Size', accelerator: 'CmdOrCtrl+0', role: 'resetZoom' },
        { label: 'Zoom &In', accelerator: 'CmdOrCtrl+Plus', role: 'zoomIn' },
        { label: 'Zoom &Out', accelerator: 'CmdOrCtrl+-', role: 'zoomOut' },
        { type: 'separator' },
        { label: '&Toggle Fullscreen', accelerator: 'F11', role: 'togglefullscreen' }
      ]
    },
    {
      label: '&Project',
      submenu: [
        {
          label: '&Run Project',
          accelerator: 'F5',
          click: () => {
            mainWindow?.webContents.send('menu-run-project');
          }
        },
        {
          label: '&Stop Project',
          accelerator: 'Shift+F5',
          click: () => {
            mainWindow?.webContents.send('menu-stop-project');
          }
        },
        {
          label: 'Restart &Agent',
          accelerator: 'Ctrl+Shift+A',
          click: () => {
            mainWindow?.webContents.send('menu-restart-agent');
          }
        },
        { type: 'separator' },
        {
          label: 'Create &Snapshot',
          click: () => {
            mainWindow?.webContents.send('menu-create-snapshot');
          }
        },
        {
          label: '&Publish Project',
          click: () => {
            mainWindow?.webContents.send('menu-publish-project');
          }
        }
      ]
    },
    {
      label: '&Help',
      submenu: [
        {
          label: 'LocalRepl &Documentation',
          click: () => {
            shell.openExternal('https://localrepl.github.io/docs');
          }
        },
        {
          label: '&Keyboard Shortcuts',
          click: () => {
            mainWindow?.webContents.send('menu-show-shortcuts');
          }
        },
        {
          label: '&API Providers',
          click: () => {
            mainWindow?.webContents.send('menu-api-providers');
          }
        },
        { type: 'separator' },
        {
          label: '&About LocalRepl',
          click: () => {
            mainWindow?.webContents.send('menu-about');
          }
        }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// IPC Handlers
ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

ipcMain.handle('get-app-path', () => {
  return app.getAppPath();
});

ipcMain.handle('get-user-data-path', () => {
  return app.getPath('userData');
});

ipcMain.handle('store-get', (event, key: string) => {
  return store.get(key);
});

ipcMain.handle('store-set', (event, key: string, value: any) => {
  store.set(key, value);
});

ipcMain.handle('store-delete', (event, key: string) => {
  store.delete(key);
});

ipcMain.handle('show-save-dialog', async (event, options) => {
  const result = await dialog.showSaveDialog(mainWindow!, options);
  return result;
});

ipcMain.handle('show-open-dialog', async (event, options) => {
  const result = await dialog.showOpenDialog(mainWindow!, options);
  return result;
});

ipcMain.handle('show-message-box', async (event, options) => {
  const result = await dialog.showMessageBox(mainWindow!, options);
  return result;
});

ipcMain.handle('open-external', (event, url: string) => {
  return shell.openExternal(url);
});

ipcMain.handle('get-system-info', () => {
  return {
    platform: process.platform,
    arch: process.arch,
    version: process.version,
    isDev: isDev
  };
});

// App event handlers
app.whenReady().then(() => {
  createWindow();
  createMenu();
  
  if (!isDev) {
    startBackendServer();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  stopBackendServer();
  
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  stopBackendServer();
});

// Security: Prevent new window creation
app.on('web-contents-created', (event, contents) => {
  contents.on('new-window', (event, navigationUrl) => {
    event.preventDefault();
    shell.openExternal(navigationUrl);
  });
});