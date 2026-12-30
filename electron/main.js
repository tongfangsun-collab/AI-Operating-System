const { app, BrowserWindow, ipcMain, session, shell } = require('electron');
const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const BACKEND_URL = process.env.ANTIGRAVITY_BACKEND_URL || 'http://127.0.0.1:8765';

const APP_PARTITIONS = [
  'persist:brave',
  'persist:figma',
  'persist:gdrive',
  'persist:github',
  'persist:gsheets',
  'persist:antigravity'
];

// Clean macOS Chrome User-Agent so Google Drive/Sheets/Figma/Antigravity OAuth never flags Electron (P8 + G4)
const CHROME_MAC_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';

// Real Brave Shields ad & tracker blocking patterns
const AD_TRACKER_PATTERNS = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'adservice.google.',
  'googletagmanager.com',
  'google-analytics.com',
  'analytics.google.com',
  'connect.facebook.net',
  'ads.twitter.com',
  'adnxs.com',
  'criteo.com',
  'outbrain.com',
  'taboola.com',
  'scorecardresearch.com',
  'quantserve.com',
  'hotjar.com',
  'mixpanel.com',
  'segment.io',
  'amazon-adsystem.com',
  'ads.linkedin.com',
  'bat.bing.com',
  'clarity.ms',
  'youtube.com/api/stats/ads',
  'youtube.com/pagead/',
  'youtube.com/ptracking'
];

let mainWindow = null;
let braveShieldsEnabled = true;
let braveBlockedCount = 0;
const braveRecentHosts = [];

function isAuthPopupUrl(url) {
  if (!url) return false;
  const low = url.toLowerCase();
  return (
    low.includes('accounts.google.com') ||
    low.includes('accounts.youtube.com') ||
    low.includes('github.com/login') ||
    low.includes('github.com/sessions') ||
    low.includes('figma.com/login') ||
    low.includes('figma.com/oauth') ||
    low.includes('appleid.apple.com') ||
    low.includes('login.microsoftonline.com') ||
    low.includes('/oauth') ||
    low.includes('/signin')
  );
}

function matchesAdTracker(url) {
  if (!url) return false;
  const low = url.toLowerCase();
  for (const pat of AD_TRACKER_PATTERNS) {
    if (low.includes(pat)) return true;
  }
  return false;
}

function broadcastShieldsState() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('brave-shields-update', {
      enabled: braveShieldsEnabled,
      blockedCount: braveBlockedCount,
      recentHosts: braveRecentHosts.slice(0, 12)
    });
  }
}

function uniqueDownloadPath(dir, filename) {
  const safeName = (filename || 'download').replace(/[\/\\?%*:|"<>]/g, '_');
  const parsed = path.parse(safeName);
  let candidate = path.join(dir, safeName);
  let i = 1;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, `${parsed.name} (${i})${parsed.ext}`);
    i += 1;
  }
  return candidate;
}

function configureAppPartitions() {
  app.userAgentFallback = CHROME_MAC_UA;

  for (const part of APP_PARTITIONS) {
    const ses = session.fromPartition(part);
    ses.setUserAgent(CHROME_MAC_UA);

    // Strip Electron tokens from Client Hints so Google Sign-In accepts the browser
    ses.webRequest.onBeforeSendHeaders((details, callback) => {
      const headers = { ...details.requestHeaders };
      headers['User-Agent'] = CHROME_MAC_UA;
      if (headers['sec-ch-ua']) {
        headers['sec-ch-ua'] = '"Chromium";v="134", "Google Chrome";v="134", "Not:A-Brand";v="24"';
      }
      if (headers['Sec-CH-UA']) {
        headers['Sec-CH-UA'] = '"Chromium";v="134", "Google Chrome";v="134", "Not:A-Brand";v="24"';
      }
      callback({ requestHeaders: headers });
    });

    // Real file download handler (Graphite SVG/PNG exports, Google Drive downloads, Brave downloads)
    ses.on('will-download', (_event, item) => {
      const downloadsDir = app.getPath('downloads');
      const savePath = uniqueDownloadPath(downloadsDir, item.getFilename());
      item.setSavePath(savePath);
      const dlId = `dl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      const sendProgress = (state) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('download-status', {
            id: dlId,
            filename: path.basename(savePath),
            savePath,
            state,
            receivedBytes: item.getReceivedBytes(),
            totalBytes: item.getTotalBytes()
          });
        }
      };

      sendProgress('progressing');
      item.on('updated', (_e, state) => sendProgress(state));
      item.once('done', (_e, state) => sendProgress(state));
    });
  }

  // Real Brave Shields ad/tracker blocking on persist:brave
  const braveSession = session.fromPartition('persist:brave');
  braveSession.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (details, callback) => {
    if (braveShieldsEnabled && details.resourceType !== 'mainFrame' && matchesAdTracker(details.url)) {
      braveBlockedCount += 1;
      try {
        const host = new URL(details.url).hostname;
        if (host && braveRecentHosts[0] !== host) {
          braveRecentHosts.unshift(host);
          if (braveRecentHosts.length > 20) braveRecentHosts.pop();
        }
      } catch {
        // Ignore malformed URLs
      }
      broadcastShieldsState();
      callback({ cancel: true });
      return;
    }
    callback({});
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 980,
    minHeight: 660,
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

  mainWindow = win;
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  // Handle OAuth login popups & multi-tab links properly for every attached <webview>
  win.webContents.on('did-attach-webview', (_event, webContents) => {
    webContents.setUserAgent(CHROME_MAC_UA);
    const isBravePartition = webContents.session === session.fromPartition('persist:brave');

    webContents.setWindowOpenHandler(({ url, disposition }) => {
      if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) {
        return { action: 'deny' };
      }

      // Allow real OAuth / sign-in popups sharing the exact same persistent partition!
      if (isAuthPopupUrl(url) || disposition === 'new-window') {
        return {
          action: 'allow',
          overrideBrowserWindowOptions: {
            width: 540,
            height: 700,
            parent: win,
            autoHideMenuBar: true,
            webPreferences: {
              session: webContents.session,
              contextIsolation: true,
              nodeIntegration: false
            }
          }
        };
      }

      // In Brave, target="_blank" opens a real new browser tab in the renderer
      if (isBravePartition) {
        if (!win.isDestroyed()) {
          win.webContents.send('webview-new-tab', { url });
        }
        return { action: 'deny' };
      }

      // In Drive / Figma / GitHub / Sheets, open document links directly in the active webview
      webContents.loadURL(url);
      return { action: 'deny' };
    });

    webContents.on('did-create-window', (childWin) => {
      childWin.webContents.setUserAgent(CHROME_MAC_UA);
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

ipcMain.handle('launch-native-app', async (_event, { appName, url }) => {
  if (process.platform === 'darwin' && typeof appName === 'string' && appName.trim()) {
    const args = ['-a', appName.trim()];
    if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
      args.push(url);
    }
    return new Promise((resolve) => {
      execFile('open', args, (err) => {
        if (err && url) {
          shell.openExternal(url).finally(() => resolve({ ok: false, fallbackExternal: true }));
        } else {
          resolve({ ok: !err });
        }
      });
    });
  }
  if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
    await shell.openExternal(url);
  }
  return { ok: true };
});

ipcMain.handle('reveal-in-finder', async (_event, filePath) => {
  if (typeof filePath === 'string' && filePath.trim()) {
    shell.showItemInFolder(filePath);
  }
});

ipcMain.handle('brave-get-shields', () => ({
  enabled: braveShieldsEnabled,
  blockedCount: braveBlockedCount,
  recentHosts: braveRecentHosts.slice(0, 12)
}));

ipcMain.handle('brave-toggle-shields', () => {
  braveShieldsEnabled = !braveShieldsEnabled;
  broadcastShieldsState();
  return {
    enabled: braveShieldsEnabled,
    blockedCount: braveBlockedCount,
    recentHosts: braveRecentHosts.slice(0, 12)
  };
});

app.whenReady().then(() => {
  configureAppPartitions();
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
