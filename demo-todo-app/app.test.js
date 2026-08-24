/**
 * app.js のバリデーション（「空白のみの入力は追加されない」こと、
 * および「文字数上限（100文字）超過時にエラーメッセージを表示する」こと）を検証するテスト。
 *
 * 注意:
 * app.js はロード時にトップレベルで document.getElementById('todo-form') 等を参照し、
 * form / input / list が見つかった場合はその場で initTodoApp を呼んでリスナーを登録する。
 * そのため require はテスト用 DOM を組み立てる前（このタイミング）に行い、
 * さらにテスト用の form / input / list / error には #todo-form などの id を付けないことで、
 * 自動初期化と明示的な initTodoApp 呼び出しによる二重登録を確実に避ける。
 */
const { isValidTodoText, initTodoApp } = require('./app.js');

/** app.js 側の上限値（MAX_TODO_LENGTH）と対応するテスト側の期待値 */
const MAX_TODO_LENGTH = 100;
const ERROR_MESSAGE = `${MAX_TODO_LENGTH}文字以内で入力してください`;

describe('isValidTodoText', () => {
  it('半角スペースのみの文字列は false を返す', () => {
    expect(isValidTodoText('   ')).toBe(false);
  });

  it('タブ・改行・全角スペースなど空白類のみの文字列は false を返す', () => {
    expect(isValidTodoText('\t')).toBe(false);
    expect(isValidTodoText('\n')).toBe(false);
    expect(isValidTodoText(' \t\n ')).toBe(false);
    expect(isValidTodoText('　　')).toBe(false);
  });

  it('空文字列は false を返す', () => {
    expect(isValidTodoText('')).toBe(false);
  });

  it('文字列以外（null / undefined / 数値 / 配列）は false を返す', () => {
    expect(isValidTodoText(null)).toBe(false);
    expect(isValidTodoText(undefined)).toBe(false);
    expect(isValidTodoText(123)).toBe(false);
    expect(isValidTodoText(['牛乳を買う'])).toBe(false);
  });

  it('通常のテキストは true を返す', () => {
    expect(isValidTodoText('牛乳を買う')).toBe(true);
  });

  it('前後に空白があっても中身があれば true を返す', () => {
    expect(isValidTodoText('   牛乳を買う   ')).toBe(true);
  });

  it('境界値: trim 後 100 文字は true、101 文字は false を返す', () => {
    expect(isValidTodoText('a'.repeat(100))).toBe(true);
    expect(isValidTodoText(`  ${'a'.repeat(100)}  `)).toBe(true);
    expect(isValidTodoText('a'.repeat(101))).toBe(false);
  });

  it('境界値: 99 文字は true、上限を大きく超える 1000 文字は false を返す', () => {
    expect(isValidTodoText('a'.repeat(99))).toBe(true);
    expect(isValidTodoText('a'.repeat(1000))).toBe(false);
  });
});

describe('initTodoApp の submit ハンドラ', () => {
  let form;
  let input;
  let list;
  let error;

  /** cancelable な submit イベントを発火させる（app.js 側で preventDefault される想定） */
  const submitForm = () => {
    const event = new Event('submit', { bubbles: true, cancelable: true });
    form.dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    // テスト間で状態が汚染されないよう、毎回新しい要素を作り直す。
    // id は付けない（app.js の自動初期化対象と衝突させない）。
    document.body.innerHTML = '';

    form = document.createElement('form');
    input = document.createElement('input');
    input.type = 'text';
    list = document.createElement('ul');
    // index.html の <p id="todo-error" role="alert"> に相当するエラー表示領域
    error = document.createElement('p');
    error.setAttribute('role', 'alert');

    form.appendChild(input);
    document.body.append(form, error, list);

    initTodoApp({ form, input, list, error });
  });

  describe('空白のみの入力', () => {
    it('半角スペースのみを送信しても <li> が追加されない', () => {
      input.value = '   ';

      submitForm();

      expect(list.children).toHaveLength(0);
      expect(list.querySelectorAll('li')).toHaveLength(0);
    });

    it('半角スペースのみを送信しても input.value がクリアされず元のまま保たれる', () => {
      input.value = '   ';

      submitForm();

      expect(input.value).toBe('   ');
    });

    it('タブ・改行・全角スペースのみの入力でも <li> が追加されない', () => {
      const whitespaceInputs = ['\t', '\n', ' \t\n ', '　　'];

      whitespaceInputs.forEach((value) => {
        input.value = value;
        // 単一行 input は HTML の value sanitization algorithm により
        // 改行文字が代入時点で除去される（ブラウザ/jsdomのネイティブ挙動）。
        // そのため「元の value」ではなく「代入直後に実際に格納された値」を基準に、
        // app.js が submit 時に input.value を勝手にクリアしていないことを検証する。
        const storedValue = input.value;
        submitForm();
        expect(list.children).toHaveLength(0);
        expect(input.value).toBe(storedValue);
      });
    });

    it('空文字列を送信しても <li> が追加されない', () => {
      input.value = '';

      submitForm();

      expect(list.children).toHaveLength(0);
      expect(input.value).toBe('');
    });

    it('空白のみの送信を繰り返してもリストの件数が変化しない', () => {
      input.value = '有効なタスク';
      submitForm();
      expect(list.children).toHaveLength(1);

      input.value = '   ';
      submitForm();
      submitForm();
      submitForm();

      expect(list.children).toHaveLength(1);
      expect(input.value).toBe('   ');
    });

    it('空白のみの送信では input にフォーカスが移らない（valid 時のみ focus されるため）', () => {
      input.value = '   ';

      submitForm();

      expect(document.activeElement).not.toBe(input);
    });

    it('空白のみの送信でも submit のデフォルト動作はキャンセルされる', () => {
      input.value = '   ';

      const event = submitForm();

      expect(event.defaultPrevented).toBe(true);
    });

    it('空白のみの送信ではエラーメッセージが表示されない（サイレントに無視される）', () => {
      const whitespaceInputs = ['   ', '\t', ' \t\n ', '　　', ''];

      whitespaceInputs.forEach((value) => {
        input.value = value;
        submitForm();
        expect(error.textContent).toBe('');
        expect(list.children).toHaveLength(0);
      });
    });

    it('上限超過エラーの表示後に空白のみを送信するとエラーメッセージがクリアされる', () => {
      input.value = 'a'.repeat(101);
      submitForm();
      expect(error.textContent).toBe(ERROR_MESSAGE);

      input.value = '   ';
      submitForm();

      expect(error.textContent).toBe('');
      expect(input.getAttribute('aria-invalid')).toBe('false');
      expect(list.children).toHaveLength(0);
    });
  });

  describe('文字数上限（100文字）超過時のエラー表示', () => {
    it('trim 後 101 文字を送信するとエラーメッセージが表示される', () => {
      input.value = 'a'.repeat(101);

      submitForm();

      expect(error.textContent).toBe(ERROR_MESSAGE);
    });

    it('trim 後 101 文字を送信しても <li> が追加されない', () => {
      input.value = 'a'.repeat(101);

      submitForm();

      expect(list.children).toHaveLength(0);
      expect(list.querySelectorAll('li')).toHaveLength(0);
    });

    it('trim 後 101 文字を送信しても input.value がクリアされず元のまま保たれる', () => {
      const tooLong = 'a'.repeat(101);
      input.value = tooLong;

      submitForm();

      expect(input.value).toBe(tooLong);
    });

    it('trim 後 101 文字を送信すると input にフォーカスが戻る', () => {
      input.value = 'a'.repeat(101);

      submitForm();

      expect(document.activeElement).toBe(input);
    });

    it('trim 後 101 文字を送信すると input の aria-invalid が "true" になる', () => {
      input.value = 'a'.repeat(101);

      submitForm();

      expect(input.getAttribute('aria-invalid')).toBe('true');
    });

    it('前後に空白があっても trim 後が 101 文字ならエラーになる', () => {
      const value = `  ${'a'.repeat(101)}  `;
      input.value = value;

      submitForm();

      expect(error.textContent).toBe(ERROR_MESSAGE);
      expect(list.children).toHaveLength(0);
      expect(input.value).toBe(value);
    });

    it('上限超過の送信でも submit のデフォルト動作はキャンセルされる', () => {
      input.value = 'a'.repeat(101);

      const event = submitForm();

      expect(event.defaultPrevented).toBe(true);
    });

    it('上限を大きく超える入力（1000文字）でもエラー表示され追加されない', () => {
      input.value = 'a'.repeat(1000);

      submitForm();

      expect(error.textContent).toBe(ERROR_MESSAGE);
      expect(list.children).toHaveLength(0);
    });

    it('エラー表示後に有効な入力で再送信するとエラーがクリアされ <li> が追加される', () => {
      // まず上限超過でエラーを発生させる
      input.value = 'a'.repeat(101);
      submitForm();
      expect(error.textContent).toBe(ERROR_MESSAGE);
      expect(input.getAttribute('aria-invalid')).toBe('true');

      // 有効な入力で再送信するとエラーが解消される
      input.value = '牛乳を買う';
      submitForm();

      expect(error.textContent).toBe('');
      expect(input.getAttribute('aria-invalid')).toBe('false');
      expect(list.children).toHaveLength(1);
      expect(list.querySelector('li span').textContent).toBe('牛乳を買う');
      expect(input.value).toBe('');
    });

    it('既存の <li> がある状態で上限超過を送信してもリストの件数が変化しない', () => {
      input.value = '牛乳を買う';
      submitForm();
      expect(list.children).toHaveLength(1);

      input.value = 'a'.repeat(101);
      submitForm();

      expect(list.children).toHaveLength(1);
      expect(error.textContent).toBe(ERROR_MESSAGE);
    });
  });

  describe('有効な入力（対比のための正常系）', () => {
    it('有効なテキストを送信すると <li> が 1件追加され、input がクリアされる', () => {
      input.value = '牛乳を買う';

      submitForm();

      expect(list.children).toHaveLength(1);
      expect(list.querySelector('li span').textContent).toBe('牛乳を買う');
      expect(input.value).toBe('');
    });

    it('有効なテキストの送信ではエラーメッセージが表示されない', () => {
      input.value = '牛乳を買う';

      submitForm();

      expect(error.textContent).toBe('');
      expect(input.getAttribute('aria-invalid')).toBe('false');
    });

    it('前後の空白は trim された状態で追加される', () => {
      input.value = '   牛乳を買う   ';

      submitForm();

      expect(list.children).toHaveLength(1);
      expect(list.querySelector('li span').textContent).toBe('牛乳を買う');
      expect(list.querySelector('li button').getAttribute('aria-label')).toBe('牛乳を買う を削除');
    });

    it('境界値: trim 後 100 文字は追加され、101 文字は追加されない', () => {
      input.value = 'a'.repeat(100);
      submitForm();
      expect(list.children).toHaveLength(1);

      input.value = 'a'.repeat(101);
      submitForm();
      expect(list.children).toHaveLength(1);
      expect(input.value).toBe('a'.repeat(101));
    });

    it('境界値: trim 後 100 文字はエラーを表示せずに追加される', () => {
      input.value = `  ${'a'.repeat(100)}  `;

      submitForm();

      expect(error.textContent).toBe('');
      expect(list.children).toHaveLength(1);
      expect(list.querySelector('li span').textContent).toBe('a'.repeat(100));
      expect(input.value).toBe('');
    });

    it('削除ボタンをクリックすると該当の <li> が取り除かれる', () => {
      input.value = '牛乳を買う';
      submitForm();
      expect(list.children).toHaveLength(1);

      list.querySelector('li button').click();

      expect(list.children).toHaveLength(0);
    });
  });
});

describe('チェックボックスによる完了/未完了の切り替え', () => {
  let form;
  let input;
  let list;
  let error;

  /** cancelable な submit イベントを発火させる（app.js 側で preventDefault される想定） */
  const submitForm = () => {
    const event = new Event('submit', { bubbles: true, cancelable: true });
    form.dispatchEvent(event);
    return event;
  };

  /** テキストを送信して追加された <li> を返す */
  const addTodo = (text) => {
    input.value = text;
    submitForm();
    return list.lastElementChild;
  };

  beforeEach(() => {
    // テスト間で状態が汚染されないよう、毎回新しい要素を作り直す。
    // id は付けない（app.js の自動初期化対象と衝突させない）。
    document.body.innerHTML = '';

    form = document.createElement('form');
    input = document.createElement('input');
    input.type = 'text';
    list = document.createElement('ul');
    error = document.createElement('p');
    error.setAttribute('role', 'alert');

    form.appendChild(input);
    document.body.append(form, error, list);

    initTodoApp({ form, input, list, error });
  });

  it('チェックボックスをクリックして完了状態にすると <li> に completed クラスが付与される', () => {
    const li = addTodo('牛乳を買う');
    const checkbox = li.querySelector('input.toggle');

    checkbox.click();

    expect(li.classList.contains('completed')).toBe(true);
  });

  it('完了状態のチェックボックスをもう一度クリックすると completed クラスが外れる（未完了に戻る）', () => {
    const li = addTodo('牛乳を買う');
    const checkbox = li.querySelector('input.toggle');

    checkbox.click();
    expect(li.classList.contains('completed')).toBe(true);

    checkbox.click();

    expect(li.classList.contains('completed')).toBe(false);
  });

  it('完了⇔未完了の切り替えを複数回繰り返しても正しくトグルされる', () => {
    const li = addTodo('牛乳を買う');
    const checkbox = li.querySelector('input.toggle');

    checkbox.click();
    expect(li.classList.contains('completed')).toBe(true);

    checkbox.click();
    expect(li.classList.contains('completed')).toBe(false);

    checkbox.click();
    expect(li.classList.contains('completed')).toBe(true);
  });

  it('複数のToDoがある状態で片方だけを完了にしても、もう片方には影響しない', () => {
    const li1 = addTodo('牛乳を買う');
    const li2 = addTodo('卵を買う');
    const checkbox1 = li1.querySelector('input.toggle');
    const checkbox2 = li2.querySelector('input.toggle');

    checkbox1.click();

    expect(li1.classList.contains('completed')).toBe(true);
    expect(li2.classList.contains('completed')).toBe(false);
    expect(checkbox2.checked).toBe(false);
  });

  it('片方を完了にしたあとにもう片方を完了にしても、それぞれ独立して completed クラスが付与される', () => {
    const li1 = addTodo('牛乳を買う');
    const li2 = addTodo('卵を買う');
    const checkbox1 = li1.querySelector('input.toggle');
    const checkbox2 = li2.querySelector('input.toggle');

    checkbox1.click();
    checkbox2.click();

    expect(li1.classList.contains('completed')).toBe(true);
    expect(li2.classList.contains('completed')).toBe(true);

    // 片方だけを未完了に戻しても、もう片方は影響を受けない
    checkbox1.click();

    expect(li1.classList.contains('completed')).toBe(false);
    expect(li2.classList.contains('completed')).toBe(true);
  });

  it('チェックボックスの checked プロパティが completed クラスの付与・解除と連動している', () => {
    const li = addTodo('牛乳を買う');
    const checkbox = li.querySelector('input.toggle');

    expect(checkbox.checked).toBe(false);
    expect(li.classList.contains('completed')).toBe(false);

    checkbox.click();
    expect(checkbox.checked).toBe(true);
    expect(li.classList.contains('completed')).toBe(true);

    checkbox.click();
    expect(checkbox.checked).toBe(false);
    expect(li.classList.contains('completed')).toBe(false);
  });

  it('チェックボックスに type="checkbox" と class="toggle" が設定されている', () => {
    const li = addTodo('牛乳を買う');
    const checkbox = li.querySelector('input.toggle');

    expect(checkbox).not.toBeNull();
    expect(checkbox.type).toBe('checkbox');
    expect(checkbox.classList.contains('toggle')).toBe(true);
  });

  it('チェックボックスに項目名がそのまま aria-label として設定されている（完了状態はネイティブのchecked状態で伝わるため）', () => {
    const li = addTodo('牛乳を買う');
    const checkbox = li.querySelector('input.toggle');

    expect(checkbox.getAttribute('aria-label')).toBe('牛乳を買う');
  });

  it('<li> の子要素はチェックボックス・テキスト・削除ボタンの順で並んでいる', () => {
    const li = addTodo('牛乳を買う');

    expect(li.children).toHaveLength(3);
    expect(li.children[0].tagName).toBe('INPUT');
    expect(li.children[0].classList.contains('toggle')).toBe(true);
    expect(li.children[1].tagName).toBe('SPAN');
    expect(li.children[1].textContent).toBe('牛乳を買う');
    expect(li.children[2].tagName).toBe('BUTTON');
    expect(li.children[2].classList.contains('delete')).toBe(true);
  });

  it('完了状態にした <li> でも削除ボタンで削除できる', () => {
    const li = addTodo('牛乳を買う');
    const checkbox = li.querySelector('input.toggle');

    checkbox.click();
    expect(li.classList.contains('completed')).toBe(true);
    expect(list.children).toHaveLength(1);

    li.querySelector('button.delete').click();

    expect(list.children).toHaveLength(0);
  });
});

describe('initTodoApp に error 要素を渡さない場合（防御的実装の確認）', () => {
  let form;
  let input;
  let list;

  const submitForm = () => {
    const event = new Event('submit', { bubbles: true, cancelable: true });
    form.dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    document.body.innerHTML = '';

    form = document.createElement('form');
    input = document.createElement('input');
    input.type = 'text';
    list = document.createElement('ul');

    form.appendChild(input);
    document.body.append(form, list);

    // error を省略（undefined）して初期化する
    initTodoApp({ form, input, list });
  });

  it('有効なテキストの送信が例外なく成功する', () => {
    input.value = '牛乳を買う';

    expect(() => submitForm()).not.toThrow();

    expect(list.children).toHaveLength(1);
    expect(list.querySelector('li span').textContent).toBe('牛乳を買う');
    expect(input.value).toBe('');
  });

  it('上限超過の送信でも例外にならず、<li> も追加されない', () => {
    const tooLong = 'a'.repeat(101);
    input.value = tooLong;

    expect(() => submitForm()).not.toThrow();

    expect(list.children).toHaveLength(0);
    expect(input.value).toBe(tooLong);
    // error 要素がないため aria-invalid は設定されない
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });

  it('空白のみの送信でも例外にならず、<li> も追加されない', () => {
    input.value = '   ';

    expect(() => submitForm()).not.toThrow();

    expect(list.children).toHaveLength(0);
    expect(input.value).toBe('   ');
  });
});
