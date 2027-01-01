# Game Design Tokens

[한국어](README.md) | **English** | [日本語](README.ja.md) | [简体中文](README.zh-CN.md)

**Tell your AI what you want, and this tool takes you from game UI drafts to screen mockups and an implementation guide.**

![Main gameplay HUD screen made with GDT](docs/images/hud.jpg)

| Inventory / Equipment | Skill tree / Upgrades |
|---|---|
| ![Inventory screen showing a character and an equipment list](docs/images/inventory.jpg) | ![Skill tree screen branching out like a constellation](docs/images/skill-tree.jpg) |

- **Use the AI you already have.** Any AI that can run commands, such as Claude Code, will work. GDT needs no API key of its own.
- **One screen is one HTML file.** Double-click to open it, and edit it with any tool you like.
- **Take it to any engine.** GDT doesn't generate engine code. It gives you the implementation guide you need to rebuild the screens.

> The GDT page and the screenshots below are currently in Korean.

## Getting started

You need [Node.js](https://nodejs.org) 20 or later.

```bash
git clone https://github.com/Imeamangryang/GameDesignTokens.git
cd GameDesignTokens
npm install
npm run build:web
```

Open your AI in this folder and say:

> Read `skills/game-design-tokens/SKILL.md` and make a UI for my [genre] game

The AI explains the steps and asks whether you have any reference images. Once you answer, the GDT page opens in your browser and the AI you're talking to starts making drafts. It runs the commands for you.

**If you have drafts of your own or screenshots of games you like, share them too.** The AI doesn't copy them; it uses them as a reference for mood and visual style. You can also say something like "just use the colors as a reference."

> Use the colors in this image as a reference and make a UI for my [genre] game

## How it works

You can click the buttons on the page or just say what you want in the chat.

### 1. Pick a draft

Compare four drafts. If you don't like any of them, share your feedback or attach a reference image to get a new set.

> "Go with number 2" · "Try again, darker, with a weightier feel"

![Four drafts made from the same request](docs/images/drafts.jpg)

### 2. Check the tokens and components

From the draft you picked, the AI makes design tokens (values for color, fonts, spacing, motion and sound) and the components shared across screens, such as buttons, tabs and slots. You can try the components out right on the page, and changing a token updates every screen that uses it.

| Design tokens | Components |
|---|---|
| ![List of color tokens](docs/images/tokens.jpg) | ![Panel built from shared components, with color swatches](docs/images/parts.jpg) |

### 3. Choose your screens

Choose from a list of 51 screens, including title, inventory and combat HUD, or add your own.

> "Make the inventory and the shop"

![List for choosing which screens to make](docs/images/screens.jpg)

### 4. Review and fix

The screens are made one by one. Click a spot you want changed, leave a note, and click **반영** (Apply). The AI then makes the fix.

![Clicking a button to leave a note](docs/images/feedback.jpg)

### 5. Get the implementation guide

> "Make the implementation guide"

Each screen's structure, states, behavior and acceptance criteria are written up in `design-handoff/guide/`. Hand the guide to a developer or another AI along with the screen HTML files.

## Good to know

**I clicked a button and nothing happened.** Type "continue" in the chat. The AI has stopped waiting for input from the page.

**Where is my work saved?** When you move or back up your work, include all four of these.

| Path | Contents |
|---|---|
| `screens/` | Screen HTML |
| `gdt.project.json` | Tokens and the screen list |
| `ui-feedback.json` | Notes |
| `gdt-workspace/` | Drafts, images, sounds and history |

**I want to show someone just one screen.** Say "make a file I can share" and you'll get a single HTML file with the images and sounds included.

**I want to use it as a Windows app.** [Download the app](https://github.com/Imeamangryang/GameDesignTokens/releases/latest/download/GameDesignTokensStudio-Portable.exe) and open it. To build it yourself, run `npm run build:exe`, which creates `release/GameDesignTokensStudio-Portable.exe`. Either way, you need an AI CLI installed on your PC.

**I want to use it in other folders.** Run `npm run build:skill` to create `exports/game-design-tokens/`, then put that folder in your AI's skills folder. After that, just say "make a UI for my [genre] game."

## Leave feedback

If you've tried GDT, let us know on GitHub Discussions.

- [Show a screen you made](https://github.com/Imeamangryang/GameDesignTokens/discussions/new?category=show-and-tell)
- [Tell us where you got stuck](https://github.com/Imeamangryang/GameDesignTokens/discussions/new?category=q-a)

## Learn more

These documents are not translated.

- [Instructions and commands for AI](skills/game-design-tokens/SKILL.md)
- [File structure, editing by hand, and using it in chat apps](skills/game-design-tokens/references/portable.md)
- [What the implementation guide contains](skills/game-design-tokens/references/implementation-guide.md)
- [Contributing](CONTRIBUTING.md)

[MIT License](LICENSE)
