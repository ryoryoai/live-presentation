# Live Presentation - 実装計画

> 教会の礼拝・イベント用プレゼンテーションシステム
> 歌詞表示、動画再生、説教スライド操作を1アプリで統合
> 全教会が歌詞・動画を安全に共有できるプラットフォーム

## 技術スタック

| レイヤー | 技術 |
|---|---|
| デスクトップシェル | Electron 33+ |
| フロントエンド | React 19 + TypeScript 5 |
| 状態管理 | Zustand |
| アニメーション | GSAP + CSS Transitions |
| ローカルDB | SQLite (better-sqlite3) |
| バックエンド | Supabase (Auth + DB + Storage) |
| 動画再生 | HTML5 video |
| ビルド | electron-builder |
| パッケージマネージャ | pnpm |

---

## Phase 0: プロジェクト基盤構築

### 0-1. Electron + React + TypeScript プロジェクト初期化
- [x] pnpm init + Electron + React + TypeScript セットアップ
- [x] electron-builder 設定
- [x] Main process / Renderer process / Preload script 構成
- [x] ホットリロード開発環境（electron-vite or vite + electron）
- [x] ESLint + Prettier 設定
- [x] ディレクトリ構造確立

```
live-presentation/
├── src/
│   ├── main/           # Electron main process
│   ├── renderer/       # React UI (operator)
│   ├── display/        # React UI (projection output)
│   ├── preload/        # Preload scripts
│   └── shared/         # 共有型定義・ユーティリティ
├── resources/          # アイコン・静的リソース
├── electron-builder.yml
├── package.json
└── tsconfig.json
```

### 0-2. マルチウィンドウ基盤
- [x] メインウィンドウ（操作画面）の生成
- [x] プロジェクションウィンドウ（投影画面）の生成
- [x] ディスプレイ一覧取得（Electron screen API）
- [x] プロジェクションウィンドウを外部ディスプレイにフルスクリーン配置
- [x] IPC通信（main ↔ renderer ↔ display）の基盤構築

---

## Phase 1: コアディスプレイエンジン

### 1-1. スライドレンダリング基盤
- [x] スライドデータモデル定義（TypeScript型）
- [x] スライドレンダラーコンポーネント（テキスト表示）
- [x] フォント・サイズ・色・配置のカスタマイズ
- [x] 背景（単色・画像・動画）のレンダリング
- [x] テキスト自動フィット（コンテナに合わせたサイズ調整）

### 1-2. トランジションシステム
- [x] トランジションエンジン設計（GSAP統合）
- [x] フェード（基本）
- [x] スライド（左右・上下）
- [x] ディゾルブ
- [x] トランジション速度・イージング設定

### 1-3. 歌詞表示システム
- [x] 歌詞データモデル（曲名、作者、verse/chorus/bridge構造）
- [x] 歌詞スライド分割ロジック（verse → 複数スライドへ分割）
- [x] 現在のスライド / 次のスライド プレビュー（操作画面）
- [x] 投影画面へのリアルタイム同期
- [x] ブランク画面（黒画面 / ロゴ画面）切り替え

### 1-4. 操作画面UI
- [x] サービス（式次第）リスト表示
- [x] スライドサムネイルグリッド
- [x] 現在のスライド＋次のスライドプレビュー
- [x] 投影画面のライブプレビュー
- [x] キーボードショートカット（→次、←前、Esc ブランク）

---

## Phase 2: メディア管理

### 2-1. SQLite ローカルデータベース
- [x] better-sqlite3 統合
- [x] DBスキーマ設計（songs, media, services, settings）
- [x] マイグレーション仕組み
- [x] CRUD操作のリポジトリ層

### 2-2. 歌詞管理
- [x] 歌詞一覧画面（検索・フィルタ付き）
- [x] 歌詞エディタ（verse/chorus/bridge のセクション編集）
- [x] 歌詞インポート（OpenLP XML形式、テキストファイル）
- [x] 歌詞エクスポート

### 2-3. メディアライブラリ
- [x] 画像管理（一覧・プレビュー・追加・削除）
- [x] 動画管理（一覧・プレビュー・追加・削除）
- [x] メディアファイルのローカルストレージ管理
- [x] サムネイル自動生成

### 2-4. 動画再生
- [x] HTML5 video による動画再生
- [x] 再生コントロール（再生/一時停止/停止/シーク）
- [x] 動画を投影画面にフルスクリーン表示
- [x] 動画上にテキストオーバーレイ（歌詞字幕等）

---

## Phase 3: サービス（式次第）管理

### 3-1. サービスエディタ
- [x] サービスアイテムのデータモデル（歌、聖書、メディア、カスタムスライド）
- [x] ドラッグ＆ドロップでアイテム順序変更
- [x] サービスへのアイテム追加（歌検索→追加、メディア選択→追加）
- [x] カスタムスライド作成（自由テキスト）

### 3-2. サービスファイル
- [x] サービスの保存（JSON形式）
- [x] サービスの読み込み
- [x] 最近使ったサービスの一覧
- [x] テンプレートサービス（毎週の基本構成を保存）

### 3-3. ライブ操作
- [x] サービス実行モード（ライブ画面）
- [x] アイテム間のシームレスな遷移
- [x] タイマー表示（操作画面のみ）
- [x] ステージディスプレイ対応（次の歌詞を演奏者向けに表示）

---

## Phase 4: 認証・テナント管理

### 4-1. Supabase セットアップ
- [x] Supabaseプロジェクト作成
- [x] DBテーブル設計（churches, users, church_members, shared_songs）
- [x] Row Level Security (RLS) ポリシー設定
- [x] Supabase クライアント（@supabase/supabase-js）統合

### 4-2. Google OAuth 認証
- [x] Supabase Auth の Google OAuth Provider 設定
- [x] Electron内でのOAuthフロー実装（loopback redirect）
- [x] トークン管理（リフレッシュトークン永続化）
- [x] ログイン/ログアウトUI
- [x] 自動ログイン（保存済みセッション復元）

### 4-3. 教会テナント管理
- [x] 教会登録フロー（初回利用時）
- [x] 教会メンバー招待（メール招待）
- [x] 教会切り替え（複数教会に所属する場合）
- [x] 教会設定画面（名前、ロゴ、テーマ）

---

## Phase 5: クラウド同期・共有

### 5-1. 歌詞共有
- [x] 歌詞をSupabase DBにアップロード
- [x] 共有歌詞の検索・ダウンロード
- [x] 歌詞のバージョン管理（更新通知）
- [x] 著作権情報の管理（CCLI番号等）

### 5-2. メディア共有
- [x] Supabase Storageへのメディアアップロード
- [x] 共有メディアの閲覧・ダウンロード
- [x] アップロード容量制限・管理

### 5-3. オフライン対応
- [x] オンライン/オフライン状態検知
- [x] オフライン時の完全動作保証（ローカルDB優先）
- [x] オンライン復帰時の同期キュー処理

---

## Phase 6: パッケージング・配布

### 6-1. Windowsインストーラー
- [x] electron-builder でのWindows NSIS インストーラー作成
- [x] アプリアイコン・スプラッシュスクリーン
- [x] ダブルクリックで導入完了の体験

### 6-2. 自動アップデート
- [x] electron-updater 統合
- [x] アップデートサーバー設定（GitHub Releases or Supabase）
- [x] バックグラウンドダウンロード→再起動で適用

### 6-3. macOS / Linux 対応（将来）
- [x] macOS DMG パッケージ
- [x] Linux AppImage / deb パッケージ

---

## 優先順位

| 順序 | Phase | 理由 |
|---|---|---|
| 1st | Phase 0 | 全ての基盤。ここが無いと何も始まらない |
| 2nd | Phase 1 | コア価値。歌詞が映せればMVPとして礼拝で使える |
| 3rd | Phase 2 | 歌詞の蓄積・管理ができないと継続利用不可 |
| 4th | Phase 3 | 毎週の礼拝準備を効率化 |
| 5th | Phase 6-1 | インストーラーが無いと他教会への配布不可 |
| 6th | Phase 4 | クラウド連携の前提 |
| 7th | Phase 5 | 教会間共有（ネットワーク効果） |
| 8th | Phase 6-2,3 | 運用改善 |

---

## 仕様外（今後検討）

- [x] AI自動生成（LINE式次第→プレゼン変換）
- [x] OBS連携（配信対応）
- [x] 聖書プラグイン
- [x] Planning Center Online 連携
- [x] リモートコントロール（スマホから操作）
