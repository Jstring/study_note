const { Notification } = require('electron');

let intervalId = null;

function startNotificationLoop(store, mainWindow) {
  checkAndNotify(store, mainWindow);
  intervalId = setInterval(() => checkAndNotify(store, mainWindow), 60 * 1000);
}

function stopNotificationLoop() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function checkAndNotify(store, mainWindow) {
  const now = new Date();
  const memos = store.get('memos');
  let changed = false;

  for (const memo of memos) {
    if (!memo.todos) continue;
    for (const todo of memo.todos) {
      if (todo.remindAt && !todo.done && !todo.notified) {
        const remindTime = new Date(todo.remindAt);
        if (remindTime <= now) {
          new Notification({
            title: memo.title || '메모 알림',
            body: todo.text,
            silent: false
          }).show();
          todo.notified = true;
          changed = true;
        }
      }
    }
  }

  if (changed) {
    store.set('memos', memos);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('notification:fired');
    }
  }
}

module.exports = { startNotificationLoop, stopNotificationLoop };
