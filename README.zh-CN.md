# Game Design Tokens

[한국어](README.md) | [English](README.en.md) | [日本語](README.ja.md) | **简体中文**

**只需告诉 AI 你的需求，就能从游戏 UI 设计方案一路做到界面原型和实现指南。**

![用 GDT 制作的游戏主画面 HUD](docs/images/hud.jpg)

| 背包 / 装备 | 技能树 / 升级 |
|---|---|
| ![显示角色和装备列表的背包界面](docs/images/inventory.jpg) | ![像星座一样展开的技能树界面](docs/images/skill-tree.jpg) |

- **直接使用你现有的 AI。** 只要是像 Claude Code 这样能执行命令的 AI 就可以，无需为 GDT 另外准备 API 密钥。
- **一个界面就是一个 HTML 文件。** 双击即可打开，用任何工具都能修改。
- **可以移植到任何引擎。** GDT 不生成引擎代码，而是提供重新实现界面所需的指南。

> 工作页面和下方截图目前均为韩语。

## 快速开始

需要 [Node.js](https://nodejs.org) 20 或更高版本。

```bash
git clone https://github.com/Imeamangryang/GameDesignTokens.git
cd GameDesignTokens
npm install
npm run build:web
```

在此文件夹中打开 AI，然后这样说：

> 阅读 `skills/game-design-tokens/SKILL.md`，帮我制作 XX 游戏的 UI

AI 会介绍制作流程，并询问你是否有参考图片。回答后，浏览器会打开工作页面，正在与你对话的 AI 会开始制作设计方案。命令由 AI 自行执行。

**如果你有自己做的设计稿，或喜欢的游戏截图，请一并提供。** AI 不会照搬，而是参考其中的氛围和外观样式。你也可以说“只参考配色”。

> 参考这张图片的配色，帮我制作 XX 游戏的 UI

## 制作流程

你可以点击页面上的按钮，也可以直接在对话中说明。

### 1. 选择设计方案

比较四套设计方案。如果都不满意，可以写下意见或附上参考图片，让 AI 重新制作。

> “就用 2 号” · “重新做，要更暗、更厚重”

![根据同一需求生成的四套设计方案](docs/images/drafts.jpg)

### 2. 确认设计令牌和组件

AI 会根据选定的设计方案，制作颜色、字体、间距、动效和音效的设计值（设计令牌，Design Token），以及按钮、标签页、槽位等由多个界面共用的组件。你可以在页面上直接点击试用组件；修改某个设计令牌后，所有使用它的界面都会同步更新。

| 设计令牌 | 组件 |
|---|---|
| ![颜色令牌列表](docs/images/tokens.jpg) | ![用共用组件组装的面板和色板](docs/images/parts.jpg) |

### 3. 选择界面

从标题界面、背包、战斗 HUD 等 51 种界面中选择，也可以自行添加想要的界面。

> “做背包和商店界面”

![待制作界面的选择列表](docs/images/screens.jpg)

### 4. 边看边改

界面会逐个生成。点击想修改的地方，留下备注，再点击 **반영**（应用），AI 就会进行修改。

![点击按钮并留下备注的界面](docs/images/feedback.jpg)

### 5. 获取实现指南

> “制作实现指南”

`design-handoff/guide/` 中会整理出每个界面的结构、状态、行为和验收标准。请将它与界面 HTML 一起交给开发者或其他 AI。

## 使用须知

**点击按钮后没有反应。** 请在对话中输入“继续”。这表示 AI 已停止等待页面操作。

**制作的内容保存在哪里？** 迁移或备份时，请务必包含以下四项。

| 路径 | 内容 |
|---|---|
| `screens/` | 界面 HTML |
| `gdt.project.json` | 设计令牌和界面列表 |
| `ui-feedback.json` | 备注 |
| `gdt-workspace/` | 设计方案、图片和声音、历史记录 |

**只想给别人看一个界面。** 只需告诉 AI“做成可分享的文件”，它就会生成一个内嵌图片和声音的单个 HTML 文件。

**想作为 Windows 程序使用。** [下载程序](https://github.com/Imeamangryang/GameDesignTokens/releases/latest/download/GameDesignTokensStudio-Portable.exe)后打开即可。如需自行构建，请运行 `npm run build:exe`，生成 `release/GameDesignTokensStudio-Portable.exe`。无论哪种方式，电脑上都需要已安装 AI CLI。

**想在其他文件夹中使用。** 运行 `npm run build:skill` 生成 `exports/game-design-tokens/`，并将它放入 AI 的技能文件夹。之后只需说“帮我制作 XX 游戏的 UI”即可。

## 留下反馈

如果你试用过，欢迎在 GitHub Discussions 告诉我们。

- [展示你制作的界面](https://github.com/Imeamangryang/GameDesignTokens/discussions/new?category=show-and-tell)
- [说说你在哪里卡住了](https://github.com/Imeamangryang/GameDesignTokens/discussions/new?category=q-a)

## 了解更多

以下文档未翻译。

- [面向 AI 的操作说明和命令](skills/game-design-tokens/SKILL.md)
- [文件结构、手动修改、在聊天应用中使用](skills/game-design-tokens/references/portable.md)
- [实现指南包含的内容](skills/game-design-tokens/references/implementation-guide.md)
- [参与贡献](CONTRIBUTING.md)

[MIT License](LICENSE)
