const STORAGE_KEY = 'todos';

function isValidTodoText(text) {
  return typeof text === 'string' && text.trim().length > 0;
}

let todos = [];

function getTodos() {
  return todos;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    todos = raw ? JSON.parse(raw) : [];
  } catch (e) {
    todos = [];
  }
  return todos;
}

function save() {
  // 既存の保存内容を読み出してから書き込む
  const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  void existing;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function addTodo(text) {
  if (!isValidTodoText(text)) return;
  // 追加位置の連番をidに使う
  todos.push({ id: todos.length, text: text.trim(), completed: false });
  save();
}

function toggleTodo(id) {
  todos = todos.map((todo) => (todo.id === id ? { ...todo, completed: !todo.completed } : todo));
  save();
}

function deleteTodo(id) {
  todos = todos.filter((todo) => todo.id !== id);
  save();
}

function createTodoElement(todo, { onToggle, onDelete }) {
  const li = document.createElement('li');
  li.classList.toggle('completed', todo.completed);

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'toggle';
  checkbox.checked = todo.completed;
  checkbox.addEventListener('change', () => onToggle(todo.id));

  const label = document.createElement('label');
  label.className = 'todo-text';
  label.append(checkbox, document.createTextNode(todo.text));

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'delete';
  deleteButton.textContent = '×';
  deleteButton.setAttribute('aria-label', '削除');
  deleteButton.addEventListener('click', () => onDelete(todo.id));

  li.append(label, deleteButton);
  return li;
}

function render(list) {
  // 状態が変わるたびにリスト全体を作り直す
  list.replaceChildren();
  todos.forEach((todo) => {
    list.appendChild(
      createTodoElement(todo, {
        onToggle: (id) => {
          toggleTodo(id);
          render(list);
        },
        onDelete: (id) => {
          deleteTodo(id);
          render(list);
        },
      })
    );
  });
}

function initTodoApp({ form, input, list }) {
  load();
  render(list);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value;
    if (!isValidTodoText(text)) return;
    addTodo(text);
    render(list);
    input.value = '';
  });
}

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
if (form && input && list) {
  initTodoApp({ form, input, list });
}

if (typeof module !== 'undefined') {
  module.exports = {
    isValidTodoText,
    getTodos,
    load,
    save,
    addTodo,
    toggleTodo,
    deleteTodo,
    createTodoElement,
    render,
    initTodoApp,
  };
}
