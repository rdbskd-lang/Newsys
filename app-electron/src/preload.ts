import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // App info
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  getAppPath: () => ipcRenderer.invoke('get-app-path'),
  getUserDataPath: () => ipcRenderer.invoke('get-user-data-path'),
  getSystemInfo: () => ipcRenderer.invoke('get-system-info'),

  // Storage
  store: {
    get: (key: string) => ipcRenderer.invoke('store-get', key),
    set: (key: string, value: any) => ipcRenderer.invoke('store-set', key, value),
    delete: (key: string) => ipcRenderer.invoke('store-delete', key)
  },

  // Dialogs
  showSaveDialog: (options: any) => ipcRenderer.invoke('show-save-dialog', options),
  showOpenDialog: (options: any) => ipcRenderer.invoke('show-open-dialog', options),
  showMessageBox: (options: any) => ipcRenderer.invoke('show-message-box', options),

  // External links
  openExternal: (url: string) => ipcRenderer.invoke('open-external', url),

  // Menu events
  onMenuAction: (callback: (action: string, data?: any) => void) => {
    ipcRenderer.on('menu-new-project', callback);
    ipcRenderer.on('menu-open-project', callback);
    ipcRenderer.on('menu-settings', callback);
    ipcRenderer.on('menu-run-project', callback);
    ipcRenderer.on('menu-stop-project', callback);
    ipcRenderer.on('menu-restart-agent', callback);
    ipcRenderer.on('menu-create-snapshot', callback);
    ipcRenderer.on('menu-publish-project', callback);
    ipcRenderer.on('menu-show-shortcuts', callback);
    ipcRenderer.on('menu-api-providers', callback);
    ipcRenderer.on('menu-about', callback);
  },

  removeAllListeners: (channel: string) => {
    ipcRenderer.removeAllListeners(channel);
  }
});

// Type definitions for TypeScript
declare global {
  interface Window {
    electronAPI: {
      getAppVersion: () => Promise<string>;
      getAppPath: () => Promise<string>;
      getUserDataPath: () => Promise<string>;
      getSystemInfo: () => Promise<any>;
      store: {
        get: (key: string) => Promise<any>;
        set: (key: string, value: any) => Promise<void>;
        delete: (key: string) => Promise<void>;
      };
      showSaveDialog: (options: any) => Promise<any>;
      showOpenDialog: (options: any) => Promise<any>;
      showMessageBox: (options: any) => Promise<any>;
      openExternal: (url: string) => Promise<void>;
      onMenuAction: (callback: (action: string, data?: any) => void) => void;
      removeAllListeners: (channel: string) => void;
    };
  }
}