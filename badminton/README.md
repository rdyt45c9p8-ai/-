# スマホ審判（バドミントン）

`badminton_referee.html` をスマホのブラウザで開くだけで使えます（1ファイル・外部ライブラリなし）。

## ファイル
- `badminton_referee.html` … アプリ本体（`scoring.js` を埋め込み済み）
- `scoring.js` … 得点・サーブ判定・ゲーム終了判定・コール文のロジック（画面に依存しない）
- `test/scoring.test.js` … ロジックの自動テスト
- `build.js` … `scoring.js` を HTML に埋め込む
- `企画書_スマホ審判.md` / `CLAUDE.md` … 企画と進め方

## 開発
```
npm test        # テスト（Node 18 以上）
npm run build   # scoring.js を変えたら HTML に反映
```
`scoring.js` を変えて build を忘れると、テストが失敗して知らせます。
