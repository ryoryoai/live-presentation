# Implementation Roadmap - OpenLP Feature Parity

## Priority Order

### Wave 1 (最優先)
- [ ] **Phase 8: 聖書プラグイン** - 聖書データ管理、検索・表示、インポート
- [ ] **Phase 9: テーマシステム** - テーマウィザード、背景/フォント/エフェクト、テーマレベル

### Wave 2 (高)
- [ ] **Phase 10: 画像プラグイン強化** - フォルダ管理、サムネイル、D&D
- [ ] **Phase 11: Alerts プラグイン** - 緊急メッセージ表示、カスタム位置/スタイル
- [ ] **Phase 12: 曲インポート/エクスポート** - 7形式インポート + エクスポート + 重複検出

### Wave 3 (中)
- [ ] **Phase 13: Song Usage プラグイン** - 使用履歴追跡、レポート生成
- [ ] **Phase 14: ノート + タイミングシステム** - アイテムメモ、自動送り
- [ ] **Phase 15: 式次第強化** - .osz保存/読込、印刷、開始時間
- [ ] **Phase 16: フォーマッティングタグ** - リッチテキスト、カスタムタグ

### Wave 4 (低〜中)
- [ ] **Phase 17: リモートAPI** - REST + WebSocket
- [ ] **Phase 18: 検索システム強化** - 統合検索、プレビュー、サービス追加
- [ ] **Phase 19: キーボードショートカット強化** - カスタマイズ、コンフリクト検出
- [ ] **Phase 20: 設定画面強化** - 全設定タブ
- [ ] **Phase 21: コード表示** - 英/独/ネオラテン表記

### Wave 5 (将来)
- [ ] **Phase 22: Presentations プラグイン** - PowerPoint/PDF (Electron制約あり)
- [ ] **Phase 23: プロジェクター制御** - PJLink
- [ ] **Phase 24: ライブラリ/フォルダシステム**
- [ ] **Phase 25: 多言語対応** - i18n基盤 + 翻訳
- [ ] **Phase 26: エラーハンドリング/ログ強化**
- [ ] **Phase 27: キャッシュ/パフォーマンス最適化**

---

## Phase 8: 聖書プラグイン (詳細)

### 新規ファイル
- `src/main/bible-manager.ts` - 聖書DB管理、検索ロジック
- `src/main/bible-import.ts` - インポーター (CSV, OSIS, OpenSong, Zefania)
- `src/renderer/src/components/BibleView.tsx` - 聖書検索・表示UI
- `src/renderer/src/components/BibleSearchPanel.tsx` - 検索パネル

### 変更ファイル
- `src/shared/types.ts` - Bible型定義、BibleServiceItem
- `src/main/database.ts` - bibles, books, verses テーブル
- `src/main/index.ts` - 聖書IPC
- `src/preload/index.ts` + `index.d.ts` - 聖書API
- `src/renderer/src/stores/appStore.ts` - loadServiceItemSlides case 'scripture' 強化
- `src/renderer/src/components/ServiceView.tsx` - + Scripture ボタン
- `src/renderer/src/App.tsx` - BibleView タブ追加
- `src/renderer/src/components/Toolbar.tsx` - Bible ナビボタン
- `src/renderer/src/styles/global.css` - 聖書UI CSS

---

## Phase 9: テーマシステム (詳細)

### 新規ファイル
- `src/main/theme-manager.ts` - テーマCRUD、ファイル管理
- `src/renderer/src/components/ThemeEditor.tsx` - テーマ編集ウィザード
- `src/renderer/src/components/ThemeList.tsx` - テーマ一覧・管理

### 変更ファイル
- `src/shared/types.ts` - Theme型定義 (背景、フォント、エフェクト)
- `src/main/database.ts` - themes テーブル
- `src/main/index.ts` - テーマIPC
- `src/preload/index.ts` + `index.d.ts` - テーマAPI
- `src/renderer/src/stores/appStore.ts` - テーマ状態、テーマレベル
- `src/renderer/src/DisplayScreen.tsx` - テーマ適用レンダリング
- `src/renderer/src/components/SettingsView.tsx` - テーマ設定タブ
- `src/renderer/src/styles/global.css` - テーマエディタCSS
