import { useEffect, useCallback } from 'react'

export interface ElectronAPI {
  getAppVersion: () => Promise<string>
  getAppPath: () => Promise<string>
  getUserDataPath: () => Promise<string>
  getSystemInfo: () => Promise<any>
  store: {
    get: (key: string) => Promise<any>
    set: (key: string, value: any) => Promise<void>
    delete: (key: string) => Promise<void>
  }
  showSaveDialog: (options: any) => Promise<any>
  showOpenDialog: (options: any) => Promise<any>
  showMessageBox: (options: any) => Promise<any>
  openExternal: (url: string) => Promise<void>
  onMenuAction: (callback: (action: string, data?: any) => void) => void
  removeAllListeners: (channel: string) => void
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

export function useElectronAPI() {
  const {
    getAppVersion,
    getAppPath,
    getUserDataPath,
    getSystemInfo,
    store,
    showSaveDialog,
    showOpenDialog,
    showMessageBox,
    openExternal,
    onMenuAction,
    removeAllListeners
  } = window.electronAPI

  return {
    getAppVersion,
    getAppPath,
    getUserDataPath,
    getSystemInfo,
    store,
    showSaveDialog,
    showOpenDialog,
    showMessageBox,
    openExternal,
    onMenuAction,
    removeAllListeners
  }
}