const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('antigravityBridge', {
  scanMacApps: () => ipcRenderer.invoke('scan-mac-apps'),
  getBackendUrl: () => ipcRenderer.invoke('get-backend-url'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  launchNativeApp: (appName, url) => ipcRenderer.invoke('launch-native-app', { appName, url }),
  revealInFinder: (filePath) => ipcRenderer.invoke('reveal-in-finder', filePath),
  getBraveShields: () => ipcRenderer.invoke('brave-get-shields'),
  toggleBraveShields: () => ipcRenderer.invoke('brave-toggle-shields'),
  onBraveShieldsUpdate: (cb) => {
    ipcRenderer.on('brave-shields-update', (_event, payload) => cb(payload));
  },
  onWebviewNewTab: (cb) => {
    ipcRenderer.on('webview-new-tab', (_event, payload) => cb(payload));
  },
  onDownloadStatus: (cb) => {
    ipcRenderer.on('download-status', (_event, payload) => cb(payload));
  }
});
