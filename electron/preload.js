const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('antigravityBridge', {
  scanMacApps: () => ipcRenderer.invoke('scan-mac-apps'),
  getBackendUrl: () => ipcRenderer.invoke('get-backend-url'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url)
});
