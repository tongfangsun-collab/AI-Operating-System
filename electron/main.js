const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

const BACKEND_URL = process.env.ANTIGRAVITY_BACKEND_URL || 'http://127.0.0.1:8765';

function createWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#0b1224',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 18, y: 14 },
    vibrancy: process.platform === 'darwin' ? 'under-window' : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      sandbox: false
    }
  });

  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  // Handle target="_blank" links cleanly inside the same webview or external shell
  win.webContents.on('did-attach-webview', (_event, webContents) => {
    webContents.setWindowOpenHandler(({ url }) => {
      if (url.startsWith('http://') || url.startsWith('https://')) {
        webContents.loadURL(url);
      }
      return { action: 'deny' };
    });
  });
}

// Scan macOS /Applications and ~/Applications for installed apps
ipcMain.handle('scan-mac-apps', async () => {
  const dirs = ['/Applications', path.join(os.homedir(), 'Applications')];
  const found = new Set();

  for (const dir of dirs) {
    try {
      if (!fs.existsSync(dir)) continue;
      const entries = fs.readdirSync(dir);
      for (const entry of entries) {
        if (entry.endsWith('.app')) {
          found.add(entry.replace(/\.app$/, ''));
        }
      }
    } catch {
      // Ignore permission errors on protected directories
    }
  }

  return {
    platform: process.platform,
    installedApps: Array.from(found).sort()
  };
});

ipcMain.handle('get-backend-url', () => BACKEND_URL);

ipcMain.handle('open-external', async (_event, url) => {
  if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
    await shell.openExternal(url);
  }
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
