const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lessonViewerApp', {
  getInitialState: () => ipcRenderer.invoke('app:get-initial-state'),
  openFileDialog: () => ipcRenderer.invoke('file:open-dialog'),
  openRecentFile: (filePath) => ipcRenderer.invoke('file:open-recent', filePath),
  setAlwaysOnTop: (value) => ipcRenderer.invoke('window:set-always-on-top', value),
  toggleFullscreen: () => ipcRenderer.invoke('window:toggle-fullscreen'),
  startWindowDrag: (payload) => ipcRenderer.invoke('window:start-drag', payload),
  updateWindowDrag: (payload) => ipcRenderer.invoke('window:update-drag', payload),
  endWindowDrag: () => ipcRenderer.invoke('window:end-drag'),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  persistSlideState: (payload) => ipcRenderer.invoke('deck:persist-slide-state', payload),
  getGuestPreloadPath: () => ipcRenderer.invoke('app:get-guest-preload-path')
});
