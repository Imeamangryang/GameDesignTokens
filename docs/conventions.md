# Game Design Tokens (`gdt`) — Authoring Conventions & Invariants

This document defines the strict architectural invariants enforced by `@gdt/core` (`validateProject`, `auditTokenMaturity`) across all built-in registry packs and user/agent workspace overlays (`gdt-workspace/`).

---

## 1. Zero Hardcoded Literals (`zero-hardcoded-literal`)

Every `ScreenSpec` and `CompoundComponentDef` **must** bind visual, spatial, and temporal properties exclusively through `{token.path}` references inside `styleTokens`.

- **Forbidden**: Raw hex/RGB colors (`#ff3b30`, `rgb(...)`), raw pixel dimensions (`16px`), or raw millisecond durations (`250ms`) in `styleTokens` or `props`.
- **Required**: Semantic token paths such as `"{color.surface.panel}"`, `"{color.text.primary}"`, `"{space.md}"`, `"{motion.spring.snappy}"`, or `"{semantic.rarity.legendary}"`.

## 2. Perceptual OKLCH & 3D World-Backdrop Readability

- All color tokens are authored in **perceptual OKLCH** (`{ l: 0..1, c: 0..0.37, h: 0..360, alpha?: 0..1 }`) and compiled deterministically into `sRGB Hex`, `CSS oklch()`, and `Linear RGBA (0..1)` with binary-search chroma gamut clamping.
- Text over UI surfaces must pass `panel-text-contrast` (`>= 4.5:1` WCAG contrast).
- Diegetic and HUD elements (`layer: "hud"`) must define `hud.readability.backplate` and `hud.readability.textHalo` so UI remains legible across both blinding `bright-snowfield` (`L ≈ 0.92`) and pitch-black `dark-dungeon` (`L ≈ 0.08`) backdrops (`hud-world-backdrop-contrast`).

## 3. 4-Mode Color-Vision Deficiency (CVD) & Dual Encoding

- Semantic game states (`semantic.rarity.*`, `semantic.element.*`, `semantic.status.*`) must use `$type: "semantic.dual"` (`DualEncodedSemanticValue`), pairing `color` with `iconId`, `pattern`, and `badgeShape`.
- Distinct semantic states must never collapse under Protanopia, Deuteranopia, Tritanopia, or Achromatopsia (`cvd-dual-encoding`).

## 4. Form-Factor Ergonomics & Localization Resilience

- `steam-deck-handheld` (`7"–8"`) and `mobile-touch` form factors enforce minimum font size and hit-target minimums (`form-factor-min-size`).
- Every text-bearing `ScreenNode` must declare an explicit `overflowPolicy` (`wrap`, `ellipsis`, `marquee`, or `autoShrink`) so German (`+35%` expansion), CJK, and `maxOverflow` (`999,999,999`) fixtures never clip or break layout. A missing policy is an **error** (`localization-overflow`).
- Text boxes grow with content: a `wrap` node with a `fixed` size inside a `vertical` parent is a warning. Long lists live inside a `ScrollView`.
- Use `ellipsis` only where the mockup itself truncates; never add truncation, auto-shrink, or negative spacing to hide clipping. `autoShrink` must be a deliberate design choice (the guide flags it for review).

## 5. Pure Deterministic Choreography (`state = evaluate(t, seed)`)

- Situation recipes (`SituationRecipe`) are pure functions of `(elapsedMs, seed)` evaluated by `@gdt/director`.
- **Forbidden**: `setTimeout`, `setInterval`, stateful frame accumulators that break arbitrary scrubbing, or unseeded `Math.random()`.
- **Clock Domains**: Hitstop (`realTimeClock` freeze) pauses `simulationClock` tracks while `uiUnscaledClock` tracks (such as damage popups, parry flashes, or UI highlights) remain responsive (`hitstop-budget` <= `220ms`).
- **Stepped Pixel Quantization**: Pixel-art themes (`retro-pixel`) use `motion.stepped.default` (`fps`, `pixelSnap`, `scaleSteps`) so `@gdt/director` snaps `translateX`/`translateY` to integer pixel grids and quantizes scale steps cleanly without subpixel shimmer.

## 6. Workspace Extensibility (`gdt-workspace/`)

Custom compounds, screens, and recipes live cleanly in the project workspace without mutating core packages:

```text
gdt-workspace/
├── compounds/*.json   # CompoundComponentDef (validated via validateCustomCompound)
├── screens/*.json     # ScreenSpec (validated via validateCustomScreen)
└── recipes/*.json     # SituationRecipe (validated via validateCustomRecipe)
```

Studio watches `gdt-workspace/` in real time via SSE, and both `gdt` CLI (`add-compound`, `add-screen`, `add-recipe`) and MCP (`upsert_custom_artifact`) run the validator before persisting.

## 7. Scope: Mockup + Implementation Guide (No Engine Adapters)

- `@gdt/schema`, `@gdt/core`, `@gdt/director`, and `@gdt/renderer-web` remain **100% engine-agnostic**.
- GDT's output ends at the engine-neutral implementation guide (`gdt handoff` → `design-handoff/guide/`). It does not generate engine widgets, layout, focus, or behavior code.
- `gdt export --target web-css|unreal-cpp|godot-tres|unity-uss` writes **token value reference files** only (`@gdt/handoff/exporters.ts`). Do not extend them into adapters.

## 8. Token Tiers & Meaningful Names (`token-tier-direction`, `token-naming`)

- Tiers: `ref` (raw palette under `ref.*`), `sys` (semantic role, the default), `comp` (component families `shape.*`, `frame.*`, `surface.*`). An explicit `$tier` overrides the path-based inference.
- References flow **comp → sys → ref** only. A `sys` token referencing a `comp` token, or a `ref` token referencing anything but `ref`, is a warning.
- Screens and compounds bind `sys`/`comp` tokens, never `ref` tokens (warning).
- Token names describe meaning, never values: segments such as `size-46q`, `gap16`, `250ms` are warnings. Single-digit scale ordinals (`elevation.0`, `spacing.2xl`) and ref palette steps (`ref.color.amber.500`) are allowed.
- `gdt audit` grades token maturity against explicit criteria (tier direction, value names, ref bindings, unused and single-screen custom tokens, behavior and overflow coverage, color literals in free-form mockups).

## 9. Behavior Contracts (`behavior-contract`)

- Every selected screen should define `ScreenSpec.behavior`: the four checks (`hoverFocusSplit`, `valueCommit`, `disabledFocusable`, `focusRestore`), a rule table (`input → condition → result → sound/notice → focus`), and optional control overrides.
- Free-form `customHtml`/`customJs` mockups need it most: their behavior otherwise exists only in script and browser defaults and is lost in the guide.
- Missing contracts, empty checks or rules, unknown node targets and uncovered focusable nodes are warnings; unknown `soundEventId` / `recipeId` / `holdDurationToken` references are errors.

## 10. Acceptance Criteria & Feedback Defect Classes

- The guide carries an acceptance table: allowed differences (`tolerance`) versus failures (`text-break`, `layout-break`, `aesthetic-loss`, `missing-or-malfunction`).
- Feedback items may carry `defectClass`. Agents must not spend fix time on `tolerance` items; they confirm with the human instead.
