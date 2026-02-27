const Store = require('electron-store');
const crypto = require('crypto');

const store = new Store({
  defaults: { memos: [] }
});

function getAllMemos() {
  return store.get('memos');
}

function getMemo(id) {
  return store.get('memos').find(m => m.id === id) || null;
}

function createMemo(data) {
  const memo = {
    id: crypto.randomUUID(),
    title: data.title || '',
    content: data.content || '',
    todos: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  const memos = store.get('memos');
  memos.unshift(memo);
  store.set('memos', memos);
  return memo;
}

function updateMemo(id, data) {
  const memos = store.get('memos');
  const idx = memos.findIndex(m => m.id === id);
  if (idx === -1) throw new Error('Memo not found');

  memos[idx] = {
    ...memos[idx],
    ...data,
    id: memos[idx].id,
    createdAt: memos[idx].createdAt,
    updatedAt: new Date().toISOString()
  };
  store.set('memos', memos);
  return memos[idx];
}

function deleteMemo(id) {
  const memos = store.get('memos').filter(m => m.id !== id);
  store.set('memos', memos);
}

module.exports = { getAllMemos, getMemo, createMemo, updateMemo, deleteMemo, store };
