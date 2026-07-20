let app;
let list;

beforeEach(() => {
  jest.resetModules();
  localStorage.clear();
  document.body.innerHTML = '<ul id="todo-list"></ul>';
  list = document.getElementById('todo-list');
  app = require('./app');
});

describe('isValidTodoText', () => {
  test('空文字は無効', () => {
    expect(app.isValidTodoText('')).toBe(false);
  });

  test('空白のみの文字列は無効', () => {
    expect(app.isValidTodoText('   ')).toBe(false);
  });

  test('通常の文字列は有効', () => {
    expect(app.isValidTodoText('買い物')).toBe(true);
  });
});

describe('load', () => {
  test('localStorageが空の場合は空配列を返す', () => {
    expect(app.load()).toEqual([]);
    expect(app.getTodos()).toEqual([]);
  });

  test('localStorageに保存済みのtodosを読み込む', () => {
    localStorage.setItem('todos', JSON.stringify([{ id: 0, text: '既存のtodo', completed: false }]));
    expect(app.load()).toEqual([{ id: 0, text: '既存のtodo', completed: false }]);
  });
});

describe('addTodo', () => {
  test('空のリストに1件追加すると todos に1件入る', () => {
    app.addTodo('牛乳を買う');
    expect(app.getTodos()).toEqual([{ id: 0, text: '牛乳を買う', completed: false }]);
  });

  test('前後の空白はtrimされる', () => {
    app.addTodo('  掃除する  ');
    expect(app.getTodos()[0].text).toBe('掃除する');
  });

  test('無効なテキストは追加されない', () => {
    app.addTodo('');
    app.addTodo('   ');
    expect(app.getTodos()).toHaveLength(0);
  });

  test('追加するとlocalStorageに保存される', () => {
    app.addTodo('牛乳を買う');
    const saved = JSON.parse(localStorage.getItem('todos'));
    expect(saved).toEqual([{ id: 0, text: '牛乳を買う', completed: false }]);
  });
});

describe('toggleTodo', () => {
  test('completedが反転する', () => {
    app.addTodo('掃除');
    const [todo] = app.getTodos();

    app.toggleTodo(todo.id);
    expect(app.getTodos()[0].completed).toBe(true);

    app.toggleTodo(todo.id);
    expect(app.getTodos()[0].completed).toBe(false);
  });
});

describe('deleteTodo', () => {
  test('該当のtodoが削除される', () => {
    app.addTodo('掃除');
    const [todo] = app.getTodos();

    app.deleteTodo(todo.id);
    expect(app.getTodos()).toHaveLength(0);
  });
});

describe('render', () => {
  test('todosの件数分 li が描画される', () => {
    app.addTodo('牛乳を買う');
    app.addTodo('掃除する');
    app.render(list);

    expect(list.querySelectorAll('li')).toHaveLength(2);
  });

  test('チェックボックスをオンにすると completed クラスが付く', () => {
    app.addTodo('牛乳を買う');
    app.render(list);

    const checkbox = list.querySelector('input[type="checkbox"]');
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change'));

    expect(list.querySelector('li').classList.contains('completed')).toBe(true);
  });

  test('削除ボタンをクリックするとリストから消える', () => {
    app.addTodo('牛乳を買う');
    app.render(list);

    list.querySelector('.delete').click();

    expect(list.querySelectorAll('li')).toHaveLength(0);
    expect(app.getTodos()).toHaveLength(0);
  });
});
