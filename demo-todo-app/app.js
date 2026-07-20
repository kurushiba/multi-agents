function isValidTodoText(text) {
  return text.length > 0;
}

function createTodoElement(text) {
  const li = document.createElement('li');
  li.innerHTML = `${text} <button class="delete">×</button>`;
  li.querySelector('.delete').addEventListener('click', () => li.remove());
  return li;
}

function initTodoApp({ form, input, list }) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value;
    if (!isValidTodoText(text)) return;
    list.appendChild(createTodoElement(text));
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
  module.exports = { isValidTodoText, createTodoElement, initTodoApp };
}
