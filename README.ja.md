# Game Design Tokens

[한국어](README.md) | [English](README.en.md) | **日本語** | [简体中文](README.zh-CN.md)

**AIに話しかけるだけで、ゲームUIのデザイン案から画面モックアップ、実装ガイドまで作れるツールです。**

![GDTで作ったメインゲームプレイのHUD画面](docs/images/hud.jpg)

| インベントリ / 装備 | スキルツリー / アップグレード |
|---|---|
| ![キャラクターと装備一覧を表示するインベントリ画面](docs/images/inventory.jpg) | ![星座のように広がるスキルツリー画面](docs/images/skill-tree.jpg) |

- **いつものAIをそのまま使えます。** Claude Codeのようにコマンドを実行できるAIであればよく、GDT用のAPIキーを別途用意する必要はありません。
- **1つの画面が1つのHTMLファイルです。** ダブルクリックで開け、どんなツールでも編集できます。
- **どのエンジンにも移植できます。** エンジンのコードは生成せず、作り直すときに必要な実装ガイドを用意します。

> 作業ページと以下のスクリーンショットは、現在韓国語のみです。

## 始め方

[Node.js](https://nodejs.org) 20以上が必要です。

```bash
git clone https://github.com/Imeamangryang/GameDesignTokens.git
cd GameDesignTokens
npm install
npm run build:web
```

このフォルダーでAIを開き、次のように伝えてください。

> `skills/game-design-tokens/SKILL.md`を読んで、○○ゲームのUIを作って

AIが制作の流れを案内し、参考画像があるかを尋ねます。答えるとブラウザーに作業ページが開き、会話中のAIがデザイン案を作り始めます。コマンドはAIが自動で実行します。

**自作のデザイン案や好きなゲームのスクリーンショットがあれば、一緒に渡してください。** そのまま真似るのではなく、雰囲気や形の参考にします。「色合いだけ参考にして」のように伝えてもかまいません。

> この画像の色合いを参考にして、○○ゲームのUIを作って

## 制作の流れ

ページのボタンを押しても、チャットで伝えても進められます。

### 1. デザイン案を選ぶ

4つのデザイン案を比べます。気に入るものがなければ、要望を書くか参考画像を添えて、もう一度作ってもらえます。

> 「2番にして」／「もっと暗く重厚な感じでもう一度」

![同じ依頼から生まれた4つのデザイン案](docs/images/drafts.jpg)

### 2. トークンとパーツを確認する

選んだデザイン案から、色・フォント・余白・動き・音の値（デザイントークン）と、ボタン・タブ・スロットのように複数の画面で共有するパーツを作ります。パーツはページ上で実際に操作でき、トークンを変えると、そのトークンを使うすべての画面に反映されます。

| デザイントークン | パーツ |
|---|---|
| ![カラートークンの一覧](docs/images/tokens.jpg) | ![共通パーツで組み立てたパネルと色見本](docs/images/parts.jpg) |

### 3. 画面を選ぶ

タイトル、インベントリ、戦闘HUDなど51種類の画面一覧から選ぶか、欲しい画面を自分で追加します。

> 「インベントリとショップを作って」

![作る画面を選ぶ一覧](docs/images/screens.jpg)

### 4. 見ながら直す

画面が1つずつ作られます。直したいところをクリックしてメモを残し、**반영**（反映）を押すとAIが修正します。

![ボタンをクリックしてメモを残す画面](docs/images/feedback.jpg)

### 5. 実装ガイドを受け取る

> 「実装ガイドを作って」

`design-handoff/guide/`に、画面ごとの構造、状態、動作、受け入れ基準がまとまります。画面のHTMLと一緒に、開発者や別のAIに渡してください。

## 知っておくと便利なこと

**ボタンを押しても反応がありません。** チャットに「続けて」と入力してください。AIがページからの操作を待つのをやめた状態です。

**作ったものはどこにありますか？** 移動やバックアップのときは、次の4つを必ずセットで扱ってください。

| パス | 内容 |
|---|---|
| `screens/` | 画面のHTML |
| `gdt.project.json` | トークンと画面の一覧 |
| `ui-feedback.json` | メモ |
| `gdt-workspace/` | デザイン案、画像・サウンド、これまでの履歴 |

**1つの画面だけを見せたいです。** 「共有用のファイルにして」と伝えると、画像やサウンドまで含んだ1つのHTMLファイルを作ります。

**Windowsアプリとして使いたいです。** [実行ファイルをダウンロード](https://github.com/Imeamangryang/GameDesignTokens/releases/latest/download/GameDesignTokensStudio-Portable.exe)して開いてください。自分でビルドする場合は`npm run build:exe`を実行すると、`release/GameDesignTokensStudio-Portable.exe`ができます。どちらの場合も、PCにAI CLIがインストールされている必要があります。

**別のフォルダーでも使いたいです。** `npm run build:skill`で`exports/game-design-tokens/`を作り、AIのスキルフォルダーに入れてください。その後は「○○ゲームのUIを作って」と言うだけで使えます。

## ご意見・ご感想

使ってみたら、GitHub Discussionsで教えてください。

- [作った画面を見せる](https://github.com/Imeamangryang/GameDesignTokens/discussions/new?category=show-and-tell)
- [つまずいたところを伝える](https://github.com/Imeamangryang/GameDesignTokens/discussions/new?category=q-a)

## もっと詳しく

以下のドキュメントは翻訳されていません。

- [AI向けの作業案内とコマンド](skills/game-design-tokens/SKILL.md)
- [ファイル構成、手作業での編集、チャットアプリでの使い方](skills/game-design-tokens/references/portable.md)
- [実装ガイドの内容](skills/game-design-tokens/references/implementation-guide.md)
- [コントリビュート](CONTRIBUTING.md)

[MIT License](LICENSE)
