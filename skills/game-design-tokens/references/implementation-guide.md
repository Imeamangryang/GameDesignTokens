# Behavior Contracts, Token Maturity & the Implementation Guide

A finished mockup is not enough to re-implement a screen elsewhere. In a real 44-screen port, information was lost in three places:

1. **Reading** — size rules, focus movement, state changes, and behavior the browser performs silently (e.g. a range slider's arrow keys) are not written anywhere in the mockup code.
2. **Moving** — the same values produce different results per engine (layout math, text metrics, blur/shadow, motion interruption, focus ownership).
3. **Checking** — static screenshot comparison misses motion, intermediate states, and focus.

GDT answers with data that makes the guide fall out of the mockup.

---

## 1. Behavior contract (`ScreenSpec.behavior`)

Write it for every screen, **especially free-form `customHtml`/`customJs` mockups**, by reading the mockup's real handlers, guards, failure/cancel branches, and focus return paths. Never guess.

```json
"behavior": {
  "initialFocus": "volume-slider",
  "cancelAction": "변경을 버리고 이전 화면으로",
  "checks": {
    "hoverFocusSplit": true,
    "valueCommit": "perStep",
    "disabledFocusable": "notApplicable",
    "focusRestore": "invoker"
  },
  "controls": [
    { "target": "volume-slider", "control": "slider", "valueCommit": "perStep", "step": 5 }
  ],
  "rules": [
    { "id": "vol-step", "target": "volume-slider", "input": "left/right", "result": "음량 ±5 즉시 적용", "feedback": { "soundEventId": "ui.sliderTick" }, "focus": "stay" },
    { "id": "apply", "target": "apply-btn", "input": "confirm", "condition": "변경 사항 있음",
      "result": "저장", "feedback": { "soundEventId": "ui.press", "notice": "저장했습니다" }, "focus": "stay" }
  ]
}
```

- **The four checks** (most often missed): ① hover vs focus are separate states, ② when value-changing controls commit (`continuous` | `onRelease` | `perStep` | `onConfirm` | `notApplicable`), ③ disabled/locked items still focusable (`true` | `false` | `"notApplicable"`), ④ focus return after modal cancel / list removal (`invoker` | `stableItemId` | `firstItem` | `none`).
- **Rules** are one line each: input → condition → result → sound/notice → focus. Add a line for every confirm/cancel/direction input and every guard branch (locked, not enough, failed).
- **Controls** override the default behaviors the guide lists for sliders, toggles, steppers, tabs, lists, text input, key binding and modals.
- For node-tree screens, every `target` must be a real node ID and every focusable node should appear in the contract. For free-form mockups, `target` may be an element name or CSS selector.

Validator (`behavior-contract` rule): missing contract, empty check, empty rules, unknown targets, and uncovered focusable nodes are warnings; unknown `soundEventId` / `recipeId` / `holdDurationToken` are errors.

## 2. Overflow prevention

- Every text-bearing node needs `overflowPolicy` (missing = **error**).
- A `wrap` text node must not have a fixed height inside a vertical stack (warning). Text boxes grow with content; long lists live inside a ScrollView.
- Use `ellipsis` only where the mockup already truncates. `autoShrink` should be a deliberate design choice — the guide flags it for review.

## 3. Token tiers & maturity (`gdt audit`)

- Tiers: `ref` (raw palette, `ref.*`), `sys` (semantic role — the default), `comp` (`shape.*`, `frame.*`, `surface.*`). Set `$tier` to override the path-based inference.
- References flow **comp → sys → ref** only. Screens bind `sys`/`comp`, never `ref` (warnings).
- Names describe meaning, not values: no `size-46q`, `gap16`, `250ms` (warning). Palette steps like `ref.color.amber.500` are fine in the ref tier.
- `gdt audit` (MCP `audit_token_maturity`) grades the project `mature | developing | immature` against: tier direction, value names, ref bindings, unused custom tokens, single-screen custom token ratio (≤ 30%), behavior coverage, overflow coverage, color literals in free-form mockups.

## 4. The guide (`gdt handoff` → `design-handoff/guide/`)

- `guide/README.md`: screens & flow, maturity table, engine divergence notes, acceptance criteria, implementation process.
- `guide/screens/<id>.md`: overview, structure (size rules, not coordinates), tokens by role, states, behavior (checks + control defaults + rule table), overflow + worst-case samples, choreography, acceptance checklist.
- `guide/behavior.json`: the same behavior data for machines.

## 5. Feedback defect classes

When filing or triaging feedback, set `defectClass`: `text-break`, `layout-break`, `aesthetic-loss`, `missing-or-malfunction` (failures — must fix) or `tolerance` (allowed difference — do not spend fix time; confirm with the human).
