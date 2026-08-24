ビルドツールを使わないプレーンなJavaScript + HTML製のToDoリストアプリ（`index.html` / `app.js` / `style.css`）。テストはJest + jest-environment-jsdomで、`npm test` で実行する。
 
## ワークフロー規則
 
- プロダクションコード（`app.js`など）を変更したら、ユーザーへの完了報告の前に、指示されていなくても必ず `code-reviewer` サブエージェントでレビューを受けること。
- `code-reviewer` がCriticalまたはWarningを指摘した場合は、それを修正してから完了報告すること。Suggestionへの対応は任意。
- 新しい挙動や仕様を追加・変更した場合は、`test-writer` サブエージェントでテストを追加すること。
- テストを実行して結果を確認したいときは、自分で `npm test` やJestを直接実行せず、`test-runner` サブエージェントに委譲すること。
 
## 各サブエージェントの役割境界
 
- `code-reviewer`: 読み取り専用の監査役。コードの修正はしない。
- `test-writer`: テストの作成・追記のみを行う。プロダクションコードは変更しない。
- `test-runner`: 既存テストの実行と結果の要約のみを行う。テストの作成・修正はしない。