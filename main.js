const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 960,
    height: 640,
    minWidth: 700,
    minHeight: 400,
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile('src/index.html');
}

app.whenReady().then(() => {
  const { getAllMemos, createMemo, updateMemo, deleteMemo, store } = require('./lib/store');
  const { startNotificationLoop, stopNotificationLoop } = require('./lib/notifier');

  // IPC handlers
  ipcMain.handle('memo:list', () => getAllMemos());
  ipcMain.handle('memo:create', (_e, data) => createMemo(data || {}));
  ipcMain.handle('memo:update', (_e, id, data) => updateMemo(id, data));
  ipcMain.handle('memo:delete', (_e, id) => deleteMemo(id));

  createWindow();
  startNotificationLoop(store, mainWindow);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });

  app.on('window-all-closed', () => {
    stopNotificationLoop();
    app.quit();
  });
});
