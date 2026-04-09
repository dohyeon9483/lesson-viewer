const path = require('path');
const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const { readState, writeState } = require('./window-state');
const { pushRecentFile, normalizeRecentFiles } = require('./recent-files');

let mainWindow;
let dragSession = null;

const stateFilePath = () => path.join(app.getPath('userData'), 'settings.json');
let appState = null;

function loadState() {
  appState = readState(stateFilePath());
  appState.recentFiles = normalizeRecentFiles(appState.recentFiles || []);
}

function saveState() {
  if (!appState) {
    return;
  }

  if (mainWindow && !mainWindow.isDestroyed()) {
    const bounds = mainWindow.getBounds();
    appState.bounds = bounds;
    appState.alwaysOnTop = mainWindow.isAlwaysOnTop();
    appState.lastMode = mainWindow.isFullScreen() ? 'fullscreen' : 'floating';
  }

  writeState(stateFilePath(), appState);
}

function createWindow() {
  const bounds = appState.bounds || {};
  mainWindow = new BrowserWindow({
    width: bounds.width || 1280,
    height: bounds.height || 860,
    x: Number.isInteger(bounds.x) ? bounds.x : undefined,
    y: Number.isInteger(bounds.y) ? bounds.y : undefined,
    minWidth: 240,
    minHeight: 135,
    backgroundColor: '#101522',
    frame: false,
    autoHideMenuBar: true,
    title: 'Lesson Viewer',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true
    }
  });

  mainWindow.setAlwaysOnTop(Boolean(appState.alwaysOnTop), 'screen-saver');
  mainWindow.loadFile(path.join(app.getAppPath(), 'src', 'index.html'));

  if (appState.lastMode === 'fullscreen') {
    mainWindow.once('ready-to-show', () => {
      mainWindow.setFullScreen(true);
    });
  }

  mainWindow.on('close', () => {
    saveState();
  });

  mainWindow.on('move', saveState);
  mainWindow.on('resize', saveState);
  mainWindow.on('enter-full-screen', saveState);
  mainWindow.on('leave-full-screen', saveState);
}

async function showOpenDialog() {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Open Lesson HTML',
    properties: ['openFile'],
    filters: [
      { name: 'HTML Files', extensions: ['html', 'htm'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  const selectedFile = result.filePaths[0];
  appState.lastOpenedFile = selectedFile;
  appState.recentFiles = pushRecentFile(appState.recentFiles, selectedFile);
  saveState();

  return {
    selectedFile,
    recentFiles: appState.recentFiles
  };
}

app.whenReady().then(() => {
  loadState();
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

ipcMain.handle('app:get-initial-state', () => ({
  lastOpenedFile: appState.lastOpenedFile,
  recentFiles: appState.recentFiles,
  alwaysOnTop: Boolean(appState.alwaysOnTop),
  lastMode: appState.lastMode,
  lastSlideByFile: appState.lastSlideByFile || {}
}));

ipcMain.handle('app:get-guest-preload-path', () => path.join(__dirname, 'guest-preload.js'));

ipcMain.handle('file:open-dialog', async () => showOpenDialog());

ipcMain.handle('file:open-recent', async (_, filePath) => {
  if (!filePath) {
    return null;
  }

  appState.lastOpenedFile = filePath;
  appState.recentFiles = pushRecentFile(appState.recentFiles, filePath);
  saveState();

  return {
    selectedFile: filePath,
    recentFiles: appState.recentFiles
  };
});

ipcMain.handle('window:set-always-on-top', (_, value) => {
  mainWindow.setAlwaysOnTop(Boolean(value), 'screen-saver');
  appState.alwaysOnTop = Boolean(value);
  saveState();
  return { alwaysOnTop: mainWindow.isAlwaysOnTop() };
});

ipcMain.handle('window:toggle-fullscreen', () => {
  const next = !mainWindow.isFullScreen();
  mainWindow.setFullScreen(next);
  saveState();
  return { isFullscreen: next };
});

ipcMain.handle('window:start-drag', (_, payload) => {
  if (!mainWindow || mainWindow.isDestroyed() || !payload) {
    return false;
  }

  dragSession = {
    startMouseX: payload.screenX,
    startMouseY: payload.screenY,
    startBounds: mainWindow.getBounds()
  };
  return true;
});

ipcMain.handle('window:update-drag', (_, payload) => {
  if (!mainWindow || mainWindow.isDestroyed() || !dragSession || !payload) {
    return false;
  }

  const dx = payload.screenX - dragSession.startMouseX;
  const dy = payload.screenY - dragSession.startMouseY;
  mainWindow.setBounds({
    ...dragSession.startBounds,
    x: dragSession.startBounds.x + dx,
    y: dragSession.startBounds.y + dy
  });
  return true;
});

ipcMain.handle('window:end-drag', () => {
  dragSession = null;
  saveState();
  return true;
});

ipcMain.handle('window:minimize', () => {
  mainWindow.minimize();
  return true;
});

ipcMain.handle('window:close', () => {
  mainWindow.close();
  return true;
});

ipcMain.handle('deck:persist-slide-state', (_, payload) => {
  if (!payload?.filePath) {
    return null;
  }

  appState.lastSlideByFile = {
    ...(appState.lastSlideByFile || {}),
    [payload.filePath]: payload.currentSlide || 1
  };
  saveState();

  return appState.lastSlideByFile[payload.filePath];
});
