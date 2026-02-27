const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getMemos: () => ipcRenderer.invoke('memo:list'),
  createMemo: (data) => ipcRenderer.invoke('memo:create', data),
  updateMemo: (id, data) => ipcRenderer.invoke('memo:update', id, data),
  deleteMemo: (id) => ipcRenderer.invoke('memo:delete', id),
  onNotification: (callback) => {
    ipcRenderer.on('notification:fired', callback);
  }
});
