---
name: game-design-tokens
description: >
  Design, compose, validate, mockup, and refine genre-spanning Game UI & Game Juice (OKLCH perceptual colors, analytical springs, stepped pixel motion, hitstop, trauma^2 shake, 3-layer procedural synth audio, custom game widgets/screens with behavior contracts, Spatiotemporal Feedback, token maturity audit, and an engine-neutral implementation guide) using the Game Design Tokens (`gdt`) CLI or MCP tools. Trigger whenever building game HUDs, menus, card hands, radial wheels, skill trees, loot reveals, writing a UI implementation guide from a mockup, or resolving `ui-feedback.json` items. GDT does not generate engine code.
---

# Game Design Tokens (`gdt`) — AI Agent Skill Playbook

Game UI is **not** SaaS web UI. Never generate generic flat white/gray Tailwind cards, hardcoded hex literals (`#ff0000`), or `setTimeout`-based fragile animations. Always ground game UI, presentation choreography, and sound cues in **Game Design Tokens**.

## Progressive-Disclosure References
- [`references/token-taxonomy.md`](references/token-taxonomy.md): 7 Archetype Themes (incl. `retro-pixel`), 6 Orthogonal Axes (37 presets), and granular `set-token` overrides.
- [`references/custom-widgets-and-screens.md`](references/custom-widgets-and-screens.md): Authoring Zero-Literal `CompoundComponentDef`, `ScreenSpec`, and `SituationRecipe` overlays inside `gdt-workspace/`.
- [`references/implementation-guide.md`](references/implementation-guide.md): Behavior contracts (`ScreenSpec.behavior`), overflow prevention, token tiers & `gdt audit`, the `design-handoff/guide/` output, and feedback `defectClass`.
- [`references/token-reference-files.md`](references/token-reference-files.md): Token value reference files (`web-css`, C++, GDScript, USS) — values only, not engine adapters.

---

## 1. Zero-GUI Agent Workflow (CLI & MCP)

All capabilities work 100% headlessly via `node packages/cli/dist/bin.js` (or `npx gdt`) and `packages/mcp/dist/server.js`:

1. **Discover & Recommend Harmony-Locked Presets**:
   ```bash
   node packages/cli/dist/bin.js recommend "스팀덱용 경쾌한 팝 아케이드 카드 덱빌딩 로그라이크" --apply
   node packages/cli/dist/bin.js list themes      # 7 themes (graphite, frost, ticket, iron-gothic, pop-arcade, celestial-ink, retro-pixel)
   node packages/cli/dist/bin.js list blueprints  # 7 genre blueprints
   node packages/cli/dist/bin.js list recipes     # 19 situation recipes
   node packages/cli/dist/bin.js list compounds   # Reusable game compounds
   node packages/cli/dist/bin.js list tokens      # Resolved OKLCH / physics tokens
   ```
2. **Shape Feel via 5 Vibe Macros + Granular Per-Token Overrides**:
   ```bash
   node packages/cli/dist/bin.js tweak --juice 0.78 --sharpness 0.65 --warmth 0.40
   node packages/cli/dist/bin.js set-token color.accent.primary '{"l":0.76,"c":0.18,"h":55}'
   ```
3. **Author Screen Mockups Strictly from Project Pending Screens (`gdt-workspace/screens/`)**:
   New projects start with **0 screens**. Users select needed screen types from the Game UI Database catalog or add custom screens in Studio Stage 04 (`gdt.project.json` -> `plannedScreens`). Always read the pending screen list first and author mockups ONLY for the screens requested by the project (never invent unrelated game situations or genres):
   ```bash
   node packages/cli/dist/bin.js list screens --pending --json
   node packages/cli/dist/bin.js scaffold --json
   node packages/cli/dist/bin.js add-screen gdt-workspace/screens/<screen-id>.json --select   # include a `behavior` contract
   node packages/cli/dist/bin.js add-compound gdt-workspace/compounds/<CompoundId>.json
   node packages/cli/dist/bin.js add-recipe gdt-workspace/recipes/<recipe-id>.json
   ```
   Every screen needs a **behavior contract** (`behavior`: four checks + rule table `input → condition → result → sound/notice → focus` + control overrides). Read the mockup's real handlers, guards, cancel and focus-return branches — for `customHtml`/`customJs` mockups this is the only place that behavior survives. Never guess. See [`references/implementation-guide.md`](references/implementation-guide.md).

4. **Validate Strictly & Audit Maturity Before Handing Off**:
   ```bash
   node packages/cli/dist/bin.js validate
   node packages/cli/dist/bin.js audit
   ```
   Fix every reported `ValidationIssue` using its `agentFixHint` until `0 errors`, then clear `behavior-contract` / `token-tier-direction` / `token-naming` warnings and raise the `audit` grade toward `mature`.

5. **Process Spatiotemporal Human Feedback (`ui-feedback.json`)**:
   ```bash
   # 1) Read open feedback items with exact [t0..t1]ms timeline, visual snapshot metadata & bound token paths
   node packages/cli/dist/bin.js feedback prompt

   # 2) Modify tokens/macros in gdt.project.json (NEVER hardcode raw literals!)
   node packages/cli/dist/bin.js tweak --juice 0.38

   # 3) Transition to 'needs_review' so the human can run [B] Before/After Loop Replay in Studio!
   node packages/cli/dist/bin.js feedback review --id <fb_id> --summary "Reduced heavy trauma shake via juiceIntensity 0.38"
   ```
   > **CRITICAL**: Always transition fixed items to `needs_review` (`feedback review`), **NOT** directly to `resolved`, so the human creator can verify the `[t0..t1]` Before/After replay in Studio and approve (`approve`) or reopen (`reopen --note`)!
   > Items with `defectClass: "tolerance"` are allowed differences — do not spend fix time on them; confirm with the human instead.

6. **Generate the Handoff Pack with the Engine-Neutral Implementation Guide**:
   ```bash
   node packages/cli/dist/bin.js handoff --out design-handoff   # guide/README.md, guide/screens/<id>.md, guide/behavior.json
   ```
   Implementers follow `guide/`; `exports/*` are token value reference files only. When implementing from a guide: one screen at a time, widen only after the first screen of a family passes human review, and fix the shared component/token when the same defect cause appears twice.

## 2. Non-Negotiable Game UI Architecture Rules

- **Peripheral-First HUD**: Keep the center 60% of `battle-hud` unobstructed for gameplay telegraphs.
- **Game-Native Topologies**: Use `ArcFan` for card hands, `RadialWheel` for quick wheels, `AnchorSockets` for equipment slots, `NodeGraph` for skill trees, and `PerspectiveTilt` for dynamic command blades.
- **World-Backdrop Contrast**: Every HUD element must remain legible over blinding white snowfields (`bright-snowfield`) AND dark dungeons (`dark-dungeon`) via `hud.readability` backplates and text halos.
- **Dual-Encoded Semantics**: Never encode rarity, damage type, or threat by hue alone—always pair color with `iconId` + `badgeShape` + `pattern`.
- **Pure Time-Function Juice**: Evaluate animations as `state = evaluate(t, seed)` (`@gdt/director`)—zero `setTimeout`, zero unseeded `Math.random()`.
- **Overflow Up Front**: Every text-bearing node declares `overflowPolicy`; text boxes grow with content (no fixed height); ellipsis only where the mockup already truncates.
- **Token Tiers**: Screens bind `sys`/`comp` roles, never `ref.*` palette values; references flow comp → sys → ref; names describe meaning, never values (`size-46q`).
