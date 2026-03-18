(() => {
  // --- State ---
  let todos = [];
  let filter = 'all';
  let nextId = 1;

  // --- DOM ---
  const form       = document.getElementById('todoForm');
  const input      = document.getElementById('todoInput');
  const list       = document.getElementById('todoList');
  const countEl    = document.getElementById('count');
  const clearBtn   = document.getElementById('clearCompleted');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const emptyState = document.getElementById('emptyState');
  const themeToggle = document.getElementById('themeToggle');
  const footer     = document.getElementById('footer');

  // --- Persistence ---
  function save() {
    localStorage.setItem('todos', JSON.stringify(todos));
    localStorage.setItem('nextId', String(nextId));
  }

  function load() {
    const raw = localStorage.getItem('todos');
    if (raw) todos = JSON.parse(raw);
    const id = localStorage.getItem('nextId');
    if (id) nextId = parseInt(id, 10);
  }

  // --- Theme ---
  function loadTheme() {
    const saved = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
  }

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
  });

  // --- Render ---
  function filteredTodos() {
    if (filter === 'active')    return todos.filter(t => !t.done);
    if (filter === 'completed') return todos.filter(t => t.done);
    return todos;
  }

  function render() {
    const visible = filteredTodos();

    list.innerHTML = '';
    visible.forEach(todo => {
      const li = createItem(todo);
      list.appendChild(li);
    });

    // Count
    const activeCount = todos.filter(t => !t.done).length;
    countEl.textContent = `残り ${activeCount} 件`;

    // Footer / empty state
    const hasTodos = todos.length > 0;
    footer.style.display = hasTodos ? 'flex' : 'none';
    emptyState.classList.toggle('visible', visible.length === 0);

    // Clear button
    const hasCompleted = todos.some(t => t.done);
    clearBtn.style.visibility = hasCompleted ? 'visible' : 'hidden';
  }

  function createItem(todo) {
    const li = document.createElement('li');
    li.className = `todo-item${todo.done ? ' completed' : ''}`;
    li.dataset.id = todo.id;

    // Checkbox
    const check = document.createElement('button');
    check.className = 'todo-check';
    check.setAttribute('aria-label', todo.done ? '未完了に戻す' : '完了にする');
    check.innerHTML = `
      <svg viewBox="0 0 12 12" fill="none" stroke="currentColor">
        <polyline points="1.5,6 5,9.5 10.5,2.5"/>
      </svg>`;
    check.addEventListener('click', () => toggle(todo.id));

    // Text
    const span = document.createElement('span');
    span.className = 'todo-text';
    span.textContent = todo.text;
    span.title = 'ダブルクリックで編集';

    span.addEventListener('dblclick', () => startEdit(span, todo));

    // Delete
    const del = document.createElement('button');
    del.className = 'delete-btn';
    del.setAttribute('aria-label', '削除');
    del.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="3,6 5,6 21,6"/>
        <path d="M19,6l-1,14a2,2,0,0,1-2,2H8a2,2,0,0,1-2-2L5,6"/>
        <path d="M10,11v6M14,11v6"/>
        <path d="M9,6V4a1,1,0,0,1,1-1h4a1,1,0,0,1,1,1v2"/>
      </svg>`;
    del.addEventListener('click', () => removeTodo(todo.id, li));

    li.appendChild(check);
    li.appendChild(span);
    li.appendChild(del);
    return li;
  }

  // --- Actions ---
  function addTodo(text) {
    const trimmed = text.trim();
    if (!trimmed) return;
    todos.unshift({ id: nextId++, text: trimmed, done: false });
    save();
    render();
    input.value = '';
  }

  function toggle(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
      todo.done = !todo.done;
      save();
      render();
    }
  }

  function removeTodo(id, li) {
    li.classList.add('removing');
    li.addEventListener('animationend', () => {
      todos = todos.filter(t => t.id !== id);
      save();
      render();
    }, { once: true });
  }

  function clearCompleted() {
    const removing = list.querySelectorAll('.todo-item.completed');
    if (removing.length === 0) return;

    let pending = removing.length;
    removing.forEach(li => {
      li.classList.add('removing');
      li.addEventListener('animationend', () => {
        pending--;
        if (pending === 0) {
          todos = todos.filter(t => !t.done);
          save();
          render();
        }
      }, { once: true });
    });
  }

  function startEdit(span, todo) {
    if (todo.done) return;
    span.contentEditable = 'true';
    span.focus();

    // Place cursor at end
    const range = document.createRange();
    range.selectNodeContents(span);
    range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);

    function commit() {
      span.contentEditable = 'false';
      const newText = span.textContent.trim();
      if (newText) {
        todo.text = newText;
        span.textContent = newText;
        save();
      } else {
        span.textContent = todo.text;
      }
    }

    span.addEventListener('blur', commit, { once: true });
    span.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); span.blur(); }
      if (e.key === 'Escape') {
        span.textContent = todo.text;
        span.blur();
      }
    });
  }

  // --- Events ---
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    addTodo(input.value);
  });

  clearBtn.addEventListener('click', clearCompleted);

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filter = btn.dataset.filter;
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      render();
    });
  });

  // Keyboard shortcut: press "/" to focus input
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== input) {
      e.preventDefault();
      input.focus();
    }
  });

  // --- Init ---
  load();
  loadTheme();
  render();
  input.focus();
})();
