# 外部ライブラリ（2台連動のQRコード用）

2台連動（13.2-4）を使うときだけ読み込みます。ふだんの得点・サーブ判定には使いません。

| ファイル | ライブラリ | ライセンス |
| --- | --- | --- |
| `qrcode.min.js` | [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4（QRコードを作る） | MIT（Copyright (c) 2009 Kazuhiko Arase） |
| `jsQR.min.js` | [jsQR](https://github.com/cozmo/jsQR) 1.4.0（QRコードを読む。BarcodeDetector がない端末用） | Apache License 2.0（全文は `jsQR-LICENSE.txt`） |

どちらも npm の配布物を terser で小さくしただけで、中身は変えていません。
