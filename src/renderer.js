let memos = [];
let selectedId = null;
let isDirty = false;

const memoList = document.getElementById('memo-list');
const searchInput = document.getElementById('search');
const editorContent = document.getElementById('editor-content');
const emptyState = document.getElementById('empty-state');
const titleInput = document.getElementById('memo-title');
const contentInput = document.getElementById('memo-content');
const todoListEl = document.getElementById('todo-list');

// Load memos on start
async function loadMemos() {
  memos = await window.api.getMemos();
  renderList();
}

function renderList() {
  const query = searchInput.value.toLowerCase();
  const filtered = query
    ? memos.filter(m => (m.title || '').toLowerCase().includes(query))
    : memos;

  memoList.innerHTML = '';
  for (const memo of filtered) {
    const li = document.createElement('li');
    if (memo.id === selectedId) li.classList.add('active');
    li.innerHTML = `
      <div class="memo-item-title">${escapeHtml(memo.title || '제목 없음')}</div>
      <div class="memo-item-date">${formatDate(memo.updatedAt)}</div>
    `;
    li.addEventListener('click', () => selectMemo(memo.id));
    memoList.appendChild(li);
  }
}

function selectMemo(id) {
  if (isDirty && selectedId) {
    if (!confirm('저장하지 않은 변경사항이 있습니다. 계속하시겠습니까?')) return;
  }

  selectedId = id;
  const memo = memos.find(m => m.id === id);
  if (!memo) return;

  emptyState.style.display = 'none';
  editorContent.style.display = 'flex';

  titleInput.value = memo.title || '';
  contentInput.value = memo.content || '';
  renderTodos(memo.todos || []);
  isDirty = false;
  renderList();
}

function renderTodos(todos) {
  todoListEl.innerHTML = '';
  for (const todo of todos) {
    addTodoRow(todo);
  }
}

function addTodoRow(todo = null) {
  const div = document.createElement('div');
  div.className = 'todo-item' + (todo && todo.done ? ' done' : '');
  div.dataset.todoId = todo ? todo.id : 'new-' + Date.now() + Math.random();

  const cb = document.createElement('input');
  cb.type = 'checkbox';
  cb.checked = todo ? todo.done : false;
  cb.addEventListener('change', () => {
    div.classList.toggle('done', cb.checked);
    isDirty = true;
  });

  const text = document.createElement('input');
  text.type = 'text';
  text.value = todo ? todo.text : '';
  text.placeholder = '할 일 입력...';
  text.addEventListener('input', () => { isDirty = true; });

  const remind = document.createElement('input');
  remind.type = 'datetime-local';
  if (todo && todo.remindAt) {
    remind.value = toLocalDatetimeValue(todo.remindAt);
  }
  remind.addEventListener('change', () => { isDirty = true; });

  const removeBtn = document.createElement('button');
  removeBtn.className = 'btn-remove-todo';
  removeBtn.textContent = '×';
  removeBtn.addEventListener('click', () => {
    div.remove();
    isDirty = true;
  });

  div.appendChild(cb);
  div.appendChild(text);
  div.appendChild(remind);
  div.appendChild(removeBtn);
  todoListEl.appendChild(div);
}

function collectTodos() {
  const items = todoListEl.querySelectorAll('.todo-item');
  return Array.from(items).map(div => {
    const cb = div.querySelector('input[type="checkbox"]');
    const text = div.querySelector('input[type="text"]');
    const remind = div.querySelector('input[type="datetime-local"]');

    const oldMemo = memos.find(m => m.id === selectedId);
    const oldTodo = oldMemo
      ? (oldMemo.todos || []).find(t => t.id === div.dataset.todoId)
      : null;

    const remindAt = remind.value ? new Date(remind.value).toISOString() : null;
    const remindChanged = oldTodo && oldTodo.remindAt !== remindAt;

    return {
      id: div.dataset.todoId,
      text: text.value,
      done: cb.checked,
      remindAt,
      notified: (oldTodo && oldTodo.notified && !remindChanged) ? true : false
    };
  });
}

// Save
async function saveMemo() {
  if (!selectedId) return;
  const data = {
    title: titleInput.value,
    content: contentInput.value,
    todos: collectTodos()
  };
  const updated = await window.api.updateMemo(selectedId, data);
  const idx = memos.findIndex(m => m.id === selectedId);
  if (idx !== -1) memos[idx] = updated;
  isDirty = false;
  renderList();
}

// Delete
async function deleteMemo() {
  if (!selectedId) return;
  if (!confirm('이 메모를 삭제하시겠습니까?')) return;
  await window.api.deleteMemo(selectedId);
  memos = memos.filter(m => m.id !== selectedId);
  selectedId = null;
  editorContent.style.display = 'none';
  emptyState.style.display = 'flex';
  isDirty = false;
  renderList();
}

// New memo
async function newMemo() {
  const memo = await window.api.createMemo({ title: '', content: '' });
  memos.unshift(memo);
  isDirty = false;
  selectMemo(memo.id);
}

// Helpers
function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function toLocalDatetimeValue(iso) {
  const d = new Date(iso);
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

// Event listeners
document.getElementById('btn-new').addEventListener('click', newMemo);
document.getElementById('btn-save').addEventListener('click', saveMemo);
document.getElementById('btn-delete').addEventListener('click', deleteMemo);
document.getElementById('btn-add-todo').addEventListener('click', () => addTodoRow());
searchInput.addEventListener('input', renderList);
titleInput.addEventListener('input', () => { isDirty = true; });
contentInput.addEventListener('input', () => { isDirty = true; });

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.metaKey && e.key === 'n') {
    e.preventDefault();
    newMemo();
  }
  if (e.metaKey && e.key === 's') {
    e.preventDefault();
    saveMemo();
  }
});

// Refresh on notification
window.api.onNotification(async () => {
  memos = await window.api.getMemos();
  if (selectedId) {
    const memo = memos.find(m => m.id === selectedId);
    if (memo) renderTodos(memo.todos || []);
  }
});

loadMemos();
