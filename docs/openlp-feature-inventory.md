# OpenLP 全機能一覧

Live Presentation との比較のために、OpenLP コードベースから抽出した全機能リスト。

---

## 1. プラグインシステム (9プラグイン)

| # | プラグイン | 概要 |
|---|----------|------|
| 1 | Songs | 歌詞投影 |
| 2 | Bibles | 聖書表示 |
| 3 | Presentations | Office/PDFスライド表示 |
| 4 | Media | 動画再生 |
| 5 | Images | 画像表示 |
| 6 | Custom Slides | カスタムテキストスライド |
| 7 | Alerts | 緊急メッセージ表示 |
| 8 | Song Usage | 曲使用履歴追跡・レポート |
| 9 | Planning Center | Planning Center Online連携 |

---

## 2. Songs プラグイン

### 2.1 基本機能
- 曲の作成・編集・削除
- SQLAlchemy ベースのDB
- バース単位の編集
- バース種別: Verse, Chorus, Bridge, Prechorus, Intro, Ending, Other
- バース順序管理（曲の構成定義）
- 著者管理（種別: 作詞/作曲/作詞作曲/翻訳/なし）

### 2.2 メタデータ
- タイトル + 副タイトル
- 歌詞（フォーマット付き）
- バース順序
- 著作権情報
- コメント/メモ
- CCLI番号
- テーマ割り当て
- 賛美歌集 + 番号
- トピック（タグ/カテゴリ）
- 検索用タイトル/歌詞

### 2.3 インポート形式 (25+)
1. OpenLP (.osz)
2. OpenLyrics (.xml)
3. CCLI Files (.txt)
4. ChordPro (.chopro, .chordpro)
5. DataSoul (.html)
6. DreamBeam (.xml)
7. EasySlides (.xml)
8. EasyWorship (.ews)
9. Foil Presenter (.fpm)
10. LiveWorship (.lwp)
11. Lyrix (.xml)
12. MediaShout (.dat)
13. OpenOffice (.odp)
14. OpenSong (.xml)
15. OPSPro (.xml)
16. PowerPraise (.ppl, .xml)
17. PowerSong (.cws)
18. Presentation Manager (.sng, .sbk)
19. ProPresenter (.pro4, .pro5, .pro6)
20. Singing the Faith (.xml)
21. SongBeamer (.sng)
22. SongPro (.sng)
23. SongShow Plus (.sbk, .ssa)
24. Songs of Fellowship (.xml)
25. Sunday Plus (.tm4, .tm3, .tm2)
26. Videopsalm (.xml)
27. Words of Worship (.wow, .sng)
28. Worship Assistant (.csv)
29. Worship Center Pro (.xml)
30. Zion Worx (.xml)

### 2.4 エクスポート形式
- OpenLP形式
- OpenLyrics形式

### 2.5 SongSelect連携
- CCLI SongSelectからのライセンス曲インポート
- プレビュー・インポートダイアログ

### 2.6 高度な機能
- 重複曲検出・除去
- 歌詞クリーンアップ
- 著者管理ダイアログ
- トピック管理ダイアログ
- 賛美歌集管理ダイアログ
- 伴奏音楽（メディアファイル）紐付け

---

## 3. Bibles プラグイン

### 3.1 基本機能
- 複数翻訳の聖書対応
- 聖句の検索・表示
- 書名ナビゲーション
- 章選択
- 節範囲選択

### 3.2 インポート形式 (7)
1. CSV形式
2. HTTP/オンライン聖書
3. OpenSong形式 (.xml)
4. OSIS形式 (.xml)
5. SWORD形式（モジュールベース）
6. Word Project形式
7. Zefania形式 (.xml)

### 3.3 高度な機能
- 書名のローカライズ（多言語対応）
- 検索モード（完全一致、単語、複合等）
- 節キャッシュ
- 旧約/新約の区分
- Web聖書統合

---

## 4. Presentations プラグイン

### 4.1 対応形式
- Microsoft PowerPoint (.ppt, .pptx)
- LibreOffice Impress (.odp, .pps)
- PDF (.pdf)
- Apple Keynote (.key) - macOSのみ

### 4.2 コントローラー
- PowerPoint Controller (Windows COM)
- PowerPoint Mac Controller (AppleScript)
- Impress Controller (LibreOffice/OpenOffice)
- LibreOffice Server (Linux)
- PDF Controller
- Keynote Controller (macOS AppleScript)

### 4.3 機能
- スライドナビゲーション
- スライドサムネイル
- 自動スライドタイミング
- 手動スライド送り
- フルスクリーン
- プレビュー
- サムネイル生成・キャッシュ

---

## 5. Media プラグイン

### 5.1 動画形式
- MP4, AVI, MOV, MKV, FLV, WMV, M2TS, MTS, TS, WebM, OGV
- システム依存コーデック

### 5.2 機能
- 再生コントロール（再生/一時停止/停止/シーク/音量）
- 再生位置追跡
- 長さ検出
- プレイヤー選択
- ストリーム再生対応
- 音声トラック
- 字幕対応（プラットフォーム依存）

### 5.3 プレイヤー
- システムメディアプレイヤー
- VLC統合 (python-vlc)

---

## 6. Images プラグイン

### 6.1 対応形式
- PNG, JPG/JPEG, GIF, BMP, TIFF
- 透過背景対応

### 6.2 機能
- フォルダ整理
- ファイルブラウジング
- プレビュー
- サムネイル生成
- D&Dサポート
- ハッシュベースキャッシュ

---

## 7. Custom Slides プラグイン

### 7.1 機能
- カスタムテキストスライド作成
- タグ付きテキストフォーマット
- バース/スタンザ編集
- タイトル設定
- クレジット/帰属
- テーマ割り当て
- 検索対応

---

## 8. Alerts プラグイン

### 8.1 機能
- 緊急テキストメッセージ表示
- フローティングテキスト
- カスタム位置（上/中/下）
- フォントカスタマイズ
- 色カスタマイズ
- 背景色カスタマイズ
- フォントサイズ設定
- 表示/非表示トグル
- アラートDB保存

---

## 9. Song Usage プラグイン

### 9.1 追跡
- 曲の自動再生ログ
- タイムスタンプ（日時）
- 曲名、著者、著作権、CCLI番号
- プラグインソース

### 9.2 レポート
- データ抽出/エクスポート
- 日付範囲フィルタ
- 使用統計
- 著者人気度
- CCLI準拠レポート

### 9.3 管理
- 日付指定でのデータ削除
- トラッキングON/OFF切替

---

## 10. Planning Center プラグイン

### 10.1 機能
- Planning Center Online API連携
- 礼拝プランのインポート
- 曲インポート
- カスタムスライドインポート
- 認証管理（Application ID + Secret）

---

## 11. テーマシステム

### 11.1 テーマ管理
- テーマ作成ウィザード
- テーマ編集
- テーマ複製・削除・名前変更
- テーマインポート/エクスポート
- テーマプレビュー

### 11.2 テーマ構成要素
- **背景**: 単色、グラデーション、画像、動画、ストリーム、透過
- **グラデーション**: 水平、垂直、円形、斜め
- **フォント**: 選択、サイズ、色
- **テキスト**: 配置、位置指定
- **エフェクト**: 影、縁取り、透過度
- **アニメーション/トランジション**

### 11.3 テーマレベル
- グローバルテーマ（全体適用）
- サービスレベルテーマ（上書き）
- スライドレベルテーマ（上書き）

---

## 12. 式次第（Service Manager）

### 12.1 基本機能
- アイテムリスト管理
- アイテム並べ替え
- アイテムごとのメモ
- アイテム開始時間設定
- サービスの保存/読込 (.osz形式、ZIP)
- サービスの印刷
- サービスのエクスポート

### 12.2 サービスファイル (.osz)
- ZIPアーカイブ形式
- メタデータ
- 埋め込みメディア
- テーマ参照
- ノート
- タイミング

---

## 13. スライドコントローラー

### 13.1 ライブコントローラー
- プロジェクター/出力への表示
- 現在スライド表示
- ナビゲーションコントロール
- テーマプレビュー
- ノート表示

### 13.2 プレビューコントローラー
- 次スライドプレビュー
- アイテムプレビュー
- サービスプレビュー

---

## 14. ディスプレイ・レンダリング

### 14.1 レンダリングエンジン
- Mako テンプレート
- HTML/CSS生成
- JavaScript描画
- コード表示・フォーマット

### 14.2 コード対応
- 英語表記 (C, D, E, F, G, A, B)
- ドイツ語表記 (H含む)
- ネオラテン表記 (Do, Re, Mi, Fa, Sol, La, Si)
- コード表示フォーマット
- コード行解析

### 14.3 表示モード
- 通常テキスト
- コード+歌詞
- コードのみ
- ブランクスクリーン
- テーマスクリーン
- デスクトップフォールバック

### 14.4 出力
- プロジェクター/外部ディスプレイ
- メインウィンドウプレビュー
- PDF印刷
- 印刷プレビュー

---

## 15. リモートコントロール & API

### 15.1 REST API v2 (Flask)

#### コントローラー
- `GET /controller/live-items` - ライブスライド一覧
- `GET /controller/live-item` - 現在アクティブスライド
- `POST /controller/show` - スライド表示
- `POST /controller/progress` - 前/次ナビゲーション
- `GET/POST /controller/theme-level` - テーマレベル取得/設定
- `GET /controller/themes` - テーマ一覧
- `POST /controller/clear/<controller>` - コントローラークリア

#### コア
- `POST /display` - 表示制御 (hide/show/blank/theme/desktop)
- `GET /plugins` - アクティブプラグイン一覧
- `GET /shortcuts` - キーボードショートカット一覧
- `GET /system` - システム情報
- `POST /login` - API認証
- `GET /live-image` - ライブ表示の画像取得

#### サービス
- `GET /service/items` - サービスアイテム一覧
- `POST /service/<id>` - アイテムへ移動
- `POST /service/direction` - 前/次サービスアイテム
- `POST /service/new` - 新規サービス
- `POST /service/delete/<id>` - アイテム削除

#### プラグイン別
- `GET /<plugin>/search` - 検索
- `POST /<plugin>/add` - サービスに追加
- `POST /<plugin>/live` - ライブ送出

### 15.2 WebSocket
- リアルタイム更新
- ポーリング代替
- 認証対応
- ポート設定可能

---

## 16. プロジェクター制御 (PJLink)

### 16.1 機能
- PJLink v1.0プロトコル
- プロジェクター検出
- 電源ON/OFF
- 入力ソース選択
- ステータス監視
- 接続管理
- モデル/MACアドレス追跡
- エラー状態検出

---

## 17. フォーマッティングタグ

### 17.1 機能
- カスタムテキストフォーマット
- タグ定義・編集
- フォントスタイリング
- 色タグ
- サイズ変更
- 影エフェクト
- アウトラインエフェクト
- 配置タグ
- 定義済みタグ（太字、斜体、下線等）

---

## 18. 設定・構成

### 18.1 一般設定
- 表示設定
- スライドトランジション
- スライド制限（全バース vs 1バースごと）
- 最近のファイル
- 自動プレビュー
- 自動ループ
- メディアプレイヤーコントロール表示
- メディア自動再生

### 18.2 高度な設定
- データ保存先
- プロキシ設定（なし/システム/手動）
- SSL証明書検証
- API設定（有効/無効、ポート、認証）
- WebSocketポート
- 更新チェック
- ログレベル
- シングルクリックサービスアイテム
- Escapeキー動作
- 自動保存
- キーボードショートカット設定

### 18.3 画面設定
- マルチディスプレイ検出
- プライマリスクリーン選択
- セカンダリスクリーン（プロジェクター）
- 解像度・位置設定
- X11バイパス（Linux）

---

## 19. 多言語対応

### 19.1 対応言語 (11+)
- Afrikaans, Dutch, English, French, German, Hungarian
- Indonesian, Japanese, Norwegian, Portuguese, Russian, Swedish

### 19.2 基盤
- PyQt翻訳フレームワーク
- Makoテンプレート翻訳
- JavaScript文字列翻訳
- RTL部分対応

---

## 20. キーボードショートカット

### 20.1 機能
- カスタマイズ可能なショートカット
- カテゴリ分け
- 優先度設定
- ショートカット永続化
- コンフリクト検出

### 20.2 ナビゲーション
- 前/次スライド
- サービスアイテムへ移動
- ライブ/プレビュー制御
- テーマ切替
- 表示トグル

---

## 21. ライブラリ・フォルダシステム

### 21.1 機能
- フォルダベースのライブラリ
- フォルダの追加/編集/削除
- 再帰フォルダ対応
- ファイル種別フィルタ
- ライブラリからD&D

---

## 22. その他の機能

### 22.1 ノートシステム
- サービスアイテムのメモ
- バースノート
- ノート編集ダイアログ
- ノート表示

### 22.2 タイミングシステム
- スライドタイミング
- サービスアイテム開始時間
- 長さ追跡
- メディア長検出
- タイミングによる自動送り

### 22.3 検索システム
- プラグイン別検索
- 検索結果表示
- ライブプレビュー
- 検索からサービスに追加

### 22.4 D&D
- メディアマネージャー→サービス
- サービス並べ替え
- テーマ割り当て
- クロスプラグイン操作

### 22.5 エラーハンドリング・ログ
- ファイルベースログ
- ログレベル設定
- 例外ダイアログ
- エラー検出（DB/ファイル/コーデック/権限）

### 22.6 キャッシュ・パフォーマンス
- 画像サムネイルキャッシュ
- テーマキャッシュ
- レンダー出力キャッシュ
- 遅延読込
- バックグラウンド処理
- DB索引

---

## Live Presentation 実装済み機能との対応

| OpenLP機能 | Live Presentation | 状態 |
|-----------|------------------|------|
| Songs (基本CRUD) | Songs | 実装済 |
| バース管理 | SongVerse | 実装済 |
| 著作権/CCLI | Song型 | 実装済 |
| Custom Slides | CustomServiceItem | 実装済 |
| Service Manager | Service | 実装済 |
| 動画再生 | Video playback | 実装済 |
| D&D動画 | DropZone | 実装済 |
| Google Drive連携 | google-drive.ts | 実装済 |
| テーマ（基本） | defaultBackground | 部分的 |
| マルチディスプレイ | DisplayScreen | 実装済 |
| クラウド同期 | Supabase | 実装済 |
| Google認証 | OAuth | 実装済 |
| 聖書 | - | 未実装 |
| 画像表示 | MediaServiceItem(image) | 部分的 |
| Presentations | - | 未実装 |
| Alerts | - | 未実装 |
| Song Usage | - | 未実装 |
| テーマウィザード | - | 未実装 |
| リモートAPI | - | 未実装 |
| プロジェクター制御 | - | 未実装 |
| 曲インポート | - | 未実装 |
| フォーマッティングタグ | - | 未実装 |
| ノートシステム | - | 未実装 |
| タイミング/自動送り | - | 未実装 |
| 印刷 | - | 未実装 |
| コード表示 | - | 未実装 |
| キーボードショートカット | LiveView | 部分的 |
| 検索 | searchSongs | 部分的 |
| Planning Center連携 | - | 未実装 |
