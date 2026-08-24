const MAX_TODO_LENGTH = 100;

function isValidTodoText(text) {
  if (typeof text !== 'string') return false;
  const trimmed = text.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_TODO_LENGTH;
}

function createTodoElement(text) {
  const li = document.createElement('li');

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'toggle';
  checkbox.setAttribute('aria-label', text);
  checkbox.addEventListener('change', () => {
    li.classList.toggle('completed', checkbox.checked);
  });

  const span = document.createElement('span');
  span.textContent = text;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'delete';
  button.textContent = '×';
  button.setAttribute('aria-label', `${text} を削除`);
  button.addEventListener('click', () => li.remove());

  li.append(checkbox, span, button);
  return li;
}

function initTodoApp({ form, input, list, error }) {
  const setError = (message) => {
    if (!error) return;
    error.textContent = message;
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    setError('');
    const text = input.value.trim();
    if (text.length === 0) return;
    if (!isValidTodoText(text)) {
      setError(`${MAX_TODO_LENGTH}文字以内で入力してください`);
      input.focus();
      return;
    }
    list.appendChild(createTodoElement(text));
    input.value = '';
    input.focus();
  });
}

function updateCharCount() {
  // まだ実装中
}

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const error = document.getElementById('todo-error');
if (form && input && list) {
  initTodoApp({ form, input, list, error });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { isValidTodoText, createTodoElement, initTodoApp };
}
