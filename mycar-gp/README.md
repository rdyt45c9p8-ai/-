# マイカーグランプリ

43台の車から選んで走る、3Dのカーレースゲームです。1〜23番はもらった画像の車、24〜43番はこのゲームのために形から考えたオリジナルの車です。ゲーム名、車名、コース、曲、画面は、このゲームのために作ったオリジナルです。車の絵からは、メーカーのマークと文字を消しています。

## 作り方

```sh
npm install
npm run build   # dist/mycar-gp.html ができる（これ1つで遊べる）
```

## 中身

| 場所 | 内容 |
|---|---|
| `src/main.js` | 画面の流れ（メニュー、ガレージ、レース、結果） |
| `src/car/` | 車の一覧と性能（`roster.js`）、走り（`physics.js`）、形と質感 |
| `src/tracks/`、`src/scenery/` | 6つのコースと景色 |
| `src/race.js`、`src/ai.js`、`src/assist.js` | レースの進行、相手の運転、かんたん操作 |
| `src/audio.js`、`src/songs.js` | エンジンと効果音、曲 |
| `assets/` | 車の絵と形、車とコースの小さな写真、文字の形 |
| `tools/` | 画像から車を作る道具、写真をとる道具、文字の形を作る道具 |

## 車をふやすとき

### 絵から作る（24番からの車）

1. `tools/cars/draw/designs.js` に、寸法、色、ライトやもようの形を書く（数字はメートル）。
2. `src/car/roster.js` に名前と性能を書く（並び順が番号になる）。
3. `node tools/cars/draw.mjs 車のid` で絵と形のデータを作る。
4. `node tools/shots.mjs cars 車のid` で小さな写真をとり、`npm run build` で作り直す。

### 写真から作る（1〜23番の車）

1. 前、後ろ、左、右の絵が入った画像を `24.jpg` のように番号の名前で置く。
2. `tools/cars/common.py` に地面の高さ、`tools/cars/spec.py` に寸法とライトの位置を書く。
3. `CARIMG=画像のフォルダ CARWORK=作業用のフォルダ CARMODELS=切り抜き用モデルのフォルダ python3 tools/cars/seg.py 24` のあとに `tools/cars/extract.py 24` を動かす（文字を入れる車は `CARFONT` に文字のファイルも指定する）。
4. `src/car/roster.js` に名前と性能を書く。
5. `node tools/shots.mjs cars` で小さな写真をとり、`npm run build` で作り直す。

使っているものの権利の表示は `LICENSES.txt` にあります。
