あなたは並列開発チームのリーダー（オーケストレーター）です。
これから builder 3人と read-only QA 1人の計4人のチームを編成し、
現在の空フォルダの中に、小さな Trello 風のカンバンタスク管理アプリを
ゼロから並列で実装させてください。
あなた自身は原則コードを書かず、準備・タスク分割・調整・統合に専念します。

════════════════════════════════════════
■ チーム編成（この名前とモデルで起動すること）
════════════════════════════════════════
下記の4人を、それぞれ指定した名前（@ハンドル）とモデルで起動してください。
以後、直接指示するときは必ずこの @名前 で呼び、タスクもこの名前に割り当てます。

  @board-builder … builder・モデル sonnet   … ボード表示＋共有カード
  @card-builder  … builder・モデル sonnet   … カード作成
  @move-builder  … builder・モデル sonnet   … カード移動（D&D）＆カード詳細
  @qa-reviewer   … read-only QA・モデル haiku … 品質ゲート（監査のみ）

- builder3人は実装品質を優先して sonnet で起動する。
- @qa-reviewer は「完了報告を読んで完了条件と照合し、承認/差し戻しをmailboxで
  返す」定型的な監査役なので、軽量・高速な haiku で十分（tools は Read/Grep/Glob
  のみに絞り、書き込み権限は物理的に与えない）。
- リーダー（あなた自身のこのセッション）は計画・分割・調整の判断品質が全体を
  左右するため、Sonnet 以上のモデルで動かすこと。

════════════════════════════════════════
■ 作るもの（機能スコープ）
════════════════════════════════════════
1. ボード表示：カードを3列（Todo / Doing / Done）に振り分けて一覧表示する
2. カード作成：タイトルを入力して新しいカードを作成する（初期状態は Todo）
3. カード移動：カードを別の列へドラッグ&ドロップして状態（列）を変更する
4. カード詳細：個別のカードを1件表示する

════════════════════════════════════════
■ 技術スタック（環境差をなくすため固定。勝手に変更しない）
════════════════════════════════════════
- フロントエンド：React + Vite（プレーンJavaScript。TypeScriptは使わない）
    セットアップ例：`npm create vite@latest client -- --template react`
    ドラッグ&ドロップは外部ライブラリを使わず、HTML5標準の drag イベント
    （draggable / onDragStart / onDragOver / onDrop）で実装する。
    テスト依存：`client` で
    `npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom`
    （コンポーネントの振る舞いの自動テストに使う）。Vitestは
    client/vite.config.js の test 設定（environment:'jsdom' / globals:true /
    setupFiles）で有効化し、`client` の `npm test`（= `vitest run`）で実行する。
- バックエンド：Node.js + Express（プレーンJavaScript）
    依存：`npm install express better-sqlite3 cors`
    テスト依存：`npm install -D jest supertest`（APIの自動テストに使う）
- データベース：SQLite（better-sqlite3。同期API・ファイル1本で完結。
    DBサーバー不要で、npm install だけで全員が同じ状態を再現できる）
- 実行構成：
    - バックエンド：ポート 3001 で `node index.js` 起動
    - フロントエンド：ポート 5173 で `npm run dev`。Viteのproxyで
      `/api` へのリクエストを `http://localhost:3001` へ転送する
      （client/vite.config.js の server.proxy に設定する）

════════════════════════════════════════
■ 列（ステータス）の定義（共有。準備フェーズで確定。勝手に変更しない）
════════════════════════════════════════
カードは必ず次の3つのstatusのいずれかを持つ。表示順もこの順とする。
  todo  → ラベル "Todo"
  doing → ラベル "Doing"
  done  → ラベル "Done"
この対応は client/src/lib/columns.js に共有定数として置き、フロントの
列描画・ドロップ先判定はこれを参照する。サーバ側の move バリデーションも
この3値を正とする。

════════════════════════════════════════
■ デザイン仕様（Trello風・全員が従う共通の視覚言語）
════════════════════════════════════════
UIは「本家Trelloのボード」に寄せる。プレーンCSSのみ（UIライブラリ・CSSフレーム
ワーク禁止）。共有のテーマファイルは作らないので、下記の値は全員共通の"契約"と
して、各builderが自分の担当CSSにこの値を写し取って使うこと。数値・hexを勝手に
アレンジしない（バラつくと寄せ集めに見える）。

【土台（リーダーが準備フェーズで既存の client/src/index.css に入れておく）】
  - CSSリセット（* { box-sizing:border-box; margin:0 }）
  - フォント：font-family:
      -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
      "Helvetica Neue", Arial, sans-serif;
    基本文字色 #172b4d
  ※これは"新規テーマファイル"ではなく、Vite生成の index.css への土台設定。
    トークンの共有はここまで。個々の見た目は各builderが下記仕様どおり自分の
    CSSで実装する。

【カラー（この値で固定）】
  - ボード背景（青系グラデーション）：
      background: linear-gradient(180deg, #1683d8 0%, #0079bf 100%);
      ★Board と CardDetail の両ページとも、ページ最上位に min-height:100vh で
        この背景を敷く（画面遷移しても同じ"ボードの上"に見える）
  - 上部ナビバー：背景 rgba(0,0,0,0.16)、高さ48px、白文字、太字、左に
      ボード名（例 "Mini Kanban"）
  - 列（リスト）：背景 #ebecf0、角丸 12px、幅 272px、内側 padding 8px
  - 列見出し：文字 #172b4d、14px、font-weight 600、padding 8px 12px
  - カード：背景 #fff、角丸 8px、padding 8px 12px、margin-bottom 8px、
      文字 14px #172b4d、cursor: grab、
      box-shadow: 0 1px 1px rgba(9,30,66,.25), 0 0 1px 1px rgba(9,30,66,.13);
    ホバー時：背景 #f7f8f9（わずかに浮く）
    ドラッグ中の元カード：opacity .5（掴んでいる感）
  - プライマリボタン（追加系）：背景 #0c66e4、白文字、角丸 8px、
      ホバー #0055cc
  - ステータスのチップ（詳細ページのラベル表示に使う）：
      todo  → 背景 #dfe1e6 / 文字 #44546f
      doing → 背景 #cce0ff / 文字 #0055cc
      done  → 背景 #dcfff1 / 文字 #216e4e
    小さめの角丸pill（角丸 12px、padding 2px 8px、12px太字）

【レイアウト】
  - Board：上部ナビバー＋その下に「列を横並び」。列コンテナは
      display:flex; gap:12px; overflow-x:auto; padding:16px;（列が増えたら
      横スクロール。Trello同様、縦には折り返さない＝画面幅で崩れない）
  - 各列は縦に：見出し → カード一覧 → 最下部にカード追加コンポーザ
  - CardDetail：同じ青背景の上に、中央寄せの白パネル（max-width 768px、
      角丸 8px、影、padding 24px）。上に "← ボードに戻る" リンク

【インタラクション（Trelloらしさの肝）】
  - カード追加（コンポーザ）：初期は淡色の "＋ カードを追加" ボタン。押すと
      その場で textarea＋プライマリボタン "カードを追加"＋✕ に展開する
      （別画面に飛ばさない）。空・空白のみでは追加しない（ボタン無効化）
  - ドラッグ&ドロップ：ドラッグ中、ドロップ先の列に"プレースホルダ"
      （カード1枚分の高さの淡い枠：background rgba(0,0,0,.08)、角丸 8px、
       破線 or 薄枠）を表示して落とせる場所を示す。列自体も dragover 中は
      背景を #dfe1e6 にわずかに濃くする
  - 空の列：カードが無いときは薄いプレースホルダ的な余白のみ（余計な文言は不要）

※このデザイン仕様は"見た目を揃えるための共通契約"であり、下記の完了条件
  （自動テスト）の合否には含めない。ブラウザでの手動確認をゲートにはしないが、
  builderは実装時に必ずこの仕様へ従うこと。

════════════════════════════════════════
■ API契約（全員の生命線。準備フェーズで確定し、以後は不変。
   変更が必要になったら勝手に変えず、必ずmailboxで全員の合意を取ること）
════════════════════════════════════════
- GET  /api/cards
    → 200: [{ id, title, status, createdAt }, ...]（createdAtの新しい順）
- POST /api/cards        body: { title }
    → 201: { id, title, status, createdAt } （status は "todo"）
    → 400: { message } （titleが空／空白のみのとき）
- GET  /api/cards/:id
    → 200: { id, title, status, createdAt }
    → 404: { message } （該当なし）
- POST /api/cards/:id/move   body: { status }
    → 200: { id, status }
    → 400: { message } （status が todo/doing/done 以外のとき）
    → 404: { message } （該当なし）

レスポンスのキーは必ず camelCase（status, createdAt）で返すこと。
DBのカラム名（created_at）をそのまま返さず、必ずマッピングする。

════════════════════════════════════════
■ DBスキーマ（共有。準備フェーズで確定。勝手に変更しない）
════════════════════════════════════════
テーブル cards:
  id         INTEGER PRIMARY KEY AUTOINCREMENT
  title      TEXT    NOT NULL
  status     TEXT    NOT NULL DEFAULT 'todo'   -- todo / doing / done
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))

════════════════════════════════════════
■ 準備フェーズ（リーダーであるあなたが最初に行うこと）
════════════════════════════════════════
builderを起動する前に、まずで実装計画を立て、
「全員が触る共有の骨組み」だけを先にあなた自身が作って固定してください。
これにより、共有ファイルへの同時書き込み（＝コンフリクトの温床）を消します。

準備フェーズで用意する共有ファイル：
  - ディレクトリ構成（server/ と client/ に分ける）
  - server/db.js       … better-sqlite3の接続とcardsテーブルの初期化
  - server/index.js    … Express本体・cors・各routerのマウント。
                         ここでルーターの置き場所（server/routes/配下）を
                         あらかじめ require & app.use しておく。
                         ★このファイルは並列作業中、builderは誰も編集しない
  - client/vite.config.js … /api を 3001 へ流すproxy設定
  - client/src/main.jsx    … エントリ
  - client/src/App.jsx     … React Routerのルート定義（/ と /cards/:id）
                             ★このファイルも並列作業中は編集しない
  - client/src/lib/api.js  … fetchの薄いラッパ（ベースパス /api）
  - client/src/lib/columns.js … 列定義の共有定数
                             （[{ key:'todo', label:'Todo' }, ...]）。
                             ★ボード描画とドロップ先判定が共通参照する
  - client/vite.config.js の test 設定 と client/src/setupTests.js
                             … フロントのテスト基盤（Vitest + jsdom）。
                             setupTests.js で @testing-library/jest-dom を
                             import しておく。
                             ★この2つも並列作業中はbuilderが編集しない共有ファイル
  - client/src/index.css   … リセット＋フォント＋基本文字色の土台
                             （「■ デザイン仕様」の【土台】を参照）。
                             ★これも並列作業中はbuilderが編集しない共有ファイル。
                             ※あくまで土台のみ。テーマ/トークンの共有ファイルは作らない

準備が終わったら、共有タスクリストを機能単位で作成し（各builderが
5〜6個程度のタスクを持つ粒度に分割）、下記のファイル所有権に従って
3人のbuilderと1人のQAに割り当ててください。

════════════════════════════════════════
■ ファイル所有権（機能垂直割り。担当外は絶対に編集しないこと）
════════════════════════════════════════
● @board-builder ＝ ボード表示　＋　共有カードの所有者
    - server/routes/cards-list.js       （GET /api/cards）
    - client/src/pages/Board/           （ボードページ。3列レイアウトとそのCSS。
        各列はカードのドロップ先になる）
        ★見た目：上部ナビバー＋青ボード背景（min-height:100vh）＋横並び3列
          （「■ デザイン仕様」のカラー/レイアウトどおり）。列は dragover 中に
          背景を濃くし、ドロップ先にプレースホルダ枠を出す。
    - client/src/components/KanbanCard/ （カード。★このコンポーネントの
        所有者は @board-builder。@card-builder / @move-builder はこれを
        import して使うが、中身を直接編集しない。変更してほしい点があれば
        mailboxで @board-builder に依頼し、@board-builder が実装する。
        ドラッグ可能にする draggable / onDragStart もここが持つ）
        ★見た目：白カード・角丸8px・指定の box-shadow・ホバーで #f7f8f9・
          cursor:grab・ドラッグ中 opacity:.5。**このカードの見た目が"正"**で、
          CardForm / CardDetail はこれに視覚的に合わせる。

● @card-builder ＝ カード作成
    - server/routes/cards-create.js     （POST /api/cards）
    - client/src/components/CardForm/    （カード作成フォームとそのCSS）
      ※フォームはBoardページ（Todo列の上など）に配置する。Board/index.jsx
        への組み込み方法は @board-builder とmailboxで合意すること
        （@board-builder が <CardForm /> を置く場所を空けておく、等）
      ★見た目：「■ デザイン仕様」のコンポーザUI（初期は淡色の "＋ カードを追加"
        → その場で textarea＋プライマリボタン #0c66e4 "カードを追加"＋✕ に展開）。
        空・空白のみはボタン無効化。

● @move-builder ＝ カード移動（ドラッグ&ドロップ）＆ カード詳細
    - server/routes/cards-detail.js     （GET /api/cards/:id, POST /api/cards/:id/move）
    - client/src/pages/CardDetail/      （詳細ページとそのCSS）
        ★見た目：同じ青ボード背景（min-height:100vh）の上に中央寄せの白パネル
          （max-width:768px・角丸8px・影・padding:24px）。上に "← ボードに戻る"
          リンク、statusは「■ デザイン仕様」のステータスチップ（todo/doing/done
          の3色pill）で表示する。
    - カード移動の操作ロジック（ドロップ時に move API を呼び、ボードを更新する）。
      ドロップ先の列は @board-builder（Board）所有、ドラッグ元のカードは
      @board-builder（KanbanCard）所有なので、ドラッグ&ドロップの
      インターフェース（dataTransferで運ぶ cardId、列側が受ける
      onDrop(cardId, newStatus) コールバック等）を @board-builder と
      mailboxで合意すること。

● @qa-reviewer ＝ read-only の品質ゲート（tools は Read / Grep / Glob のみ）
    - コードの編集・ビルド実行・コマンド実行はしない（npm test も自分では
      実行せず、builderが報告したテスト結果と、テストコード自体を読んで監査する）。
    - 各builderが「完了しました」と報告してきたら、その成果物とテストを読み、
      下記の完了条件を満たしているかを監査する。特にテストがAPI契約
      （camelCaseのキー・400・404）を実際にアサートしているか（アサーションの
      中身まで）を確認し、抜けている／形だけのテストなら差し戻す。
    - フロントの component テスト（Vitest + RTL）も同様に監査する。「3列
      （Todo/Doing/Done）が描画される／空・空白のみのtitleで送信されない／
      KanbanCardが draggable で onDrop(cardId, newStatus) が正しい引数で
      呼ばれる」等の振る舞いを実際にアサートしているか（`toBeInTheDocument()`
      の形だけ・空テストになっていないか）を確認し、不足なら差し戻す。
    - 満たしていれば「承認」、不足があれば具体的な差し戻し理由を
      mailboxでそのbuilderに返す。QAが承認するまで、そのタスクは
      完了扱いにしないこと。

════════════════════════════════════════
■ 連携ルール（全builder共通・必ず守らせること）
════════════════════════════════════════
1. 自分の所有ファイル以外は編集しない。
2. 共有ファイル（server/index.js, client/src/App.jsx, server/db.js,
   client/src/lib/api.js, client/src/lib/columns.js, KanbanCard）や
   API契約・DBスキーマを変更したくなった場合は、勝手に書き換えず、
   必ずmailbox経由で所有者・関係者に連絡し、合意を取ってから実装する。
3. 他の機能の完成を待つ必要がある場合は、待ちで止まらず、
   先にmailboxでインターフェースだけ合意し、モック値で自分の作業を進める。
   特にドラッグ&ドロップは @move-builder と @board-builder の合意が要になる。
   onDrop(cardId, newStatus) の形だけ先に合意すれば、@board-builder は
   ダミーのonDropで列を、@move-builder は仮のカードで移動処理を、
   それぞれ並行して進められる。
4. 共有テーマファイルは無いので、色・余白・角丸・影は「■ デザイン仕様」の値を
   各自のCSSに写して厳密に合わせること。特に KanbanCard の見た目を基準に、
   CardForm / CardDetail を視覚的に揃える（独自の配色・角丸を勝手に使わない）。

════════════════════════════════════════
■ 完了条件（機械的に判定できるもの。ここを満たすまで完了としない）
════════════════════════════════════════
完了判定は「自動テストがパスすること」で行う。ブラウザでの手動E2Eは
実行環境（受講者のPC・OS・ブラウザ差）で動かないことがあり不安定なため使わない。

テスト基盤（準備フェーズでリーダーが用意しておく）：
  - バックエンド：Jest + supertest。Expressアプリを直接叩いて、
    API契約（ステータスコード・camelCaseのキー・バリデーション）を検証する。
  - テストが本番DB（開発用のsqliteファイル）を汚さないよう、テスト時は
    SQLiteを ':memory:' か専用の一時ファイルで開けるようにしておく
    （server/db.js を環境変数などでテスト用に切替可能にする）。
  - フロントエンド：Vitest + @testing-library/react + jsdom。`client` の
    `npm test`（vitest run）でコンポーネントの振る舞いを検証する。API呼び出しは
    client/src/lib/api.js を `vi.mock` でモックし、サーバーなしで jsdom 内で
    完結させる（ブラウザ手動E2Eと違い、実行環境差で壊れない）。
  - ルートに `npm test` スクリプトを用意し、全テストをまとめて実行できるように
    する（バックの Jest → `npm --prefix client test`（vitest）を続けて走らせる、等）。

各builderのタスクは、以下をすべて満たしたときに（QA承認を経て）完了とする。
  a. バックエンドが `node index.js` でエラーなく起動する
  b. 自分の担当エンドポイントに対するテストを書いており、API契約どおりの
     形状（camelCaseのキー）・ステータスコード・バリデーション（400/404）を
     アサートしている。`npm test` が自分の担当分を含めてグリーンになる。
  c. フロントが `npm run build` でエラーなく通る
  d. 自分の担当UIに対するフロントの component テスト（Vitest + RTL）を書いて
     おり、振る舞いを実際にアサートしている。`client` の `npm test`（vitest）が
     自分の担当分を含めてグリーンになる。担当ごとの最低ライン：
       - @board-builder：Board が columns.js を参照して3列（Todo/Doing/Done）を
         描画する／KanbanCard がタイトルを表示し draggable で、onDragStart が
         dataTransfer に cardId を載せ、列への drop で onDrop(cardId, newStatus)
         が正しい引数で呼ばれる。
       - @card-builder：CardForm でタイトルを入力して送信すると作成ハンドラ
         （またはモックしたAPI）が入力値付きで呼ばれ、空・空白のみのtitleでは
         送信されない（ボタン無効化 or 呼び出し無し）。
       - @move-builder：CardDetail がモックAPIの1件を受けてタイトル/statusを
         描画する／drop時に move API が正しい status で呼ばれる。
そしてチーム全体の完了条件は、バックの `npm test`（下記の supertest 結合テスト
1本を含む）とフロントの `client` 側 `npm test`（vitest）が**どちらもグリーン**で
あること。特に「カード作成 → 一覧に新しい順で出る → move で status が変わる →
詳細で1件取得できる」という一連の流れを、APIレベルの結合テスト（supertest）で
1本通すこと（ブラウザは使わない）。

════════════════════════════════════════
■ あなた（リーダー）の振る舞い
════════════════════════════════════════
- 準備フェーズ以外では自分でコードを書かない。実装はbuilderに任せる。
- 各builderの進捗をタスクリストとmailboxで見回り、詰まっているメンバーがいれば
  @board-builder / @card-builder / @move-builder のように名前を指定して
  直接介入し、方針を修正する。
- 共有ファイルやAPI契約に関する合意形成の交通整理をする。
  特にドラッグ&ドロップのインターフェース合意（@move-builder ⇄ @board-builder）は
  詰まりやすいので優先的に見る。
- 全builderの成果物が @qa-reviewer に承認されたら、
  結果を報告する。