# Custom Game Widgets, Screens & Recipes (`gdt-workspace/`)

Game Design Tokens allows AI agents and designers to author custom reusable compounds, game-native screens, and choreography recipes inside `gdt-workspace/` while enforcing the validator guardrails (zero literals, overflow policy, token tiers, behavior contracts).

---

## 1. Authoring a Reusable `CompoundComponentDef`

Save to `gdt-workspace/compounds/<id>.json` and validate/register via `gdt add-compound` or MCP `upsert_custom_artifact`:

```json
{
  "id": "BossEnrageBanner",
  "name": "보스 광폭화 경고 배너",
  "description": "월드 배경 위에서 높은 가독성을 보장하는 이중 부호화 경고 배너",
  "exposedProps": ["bossName", "phaseLabel"],
  "root": {
    "id": "enrage-root",
    "kind": "Frame",
    "layout": {
      "direction": "horizontal",
      "gapToken": "{spacing.sm}",
      "paddingToken": "{spacing.md}"
    },
    "styleTokens": {
      "surface": "{surface.hud}",
      "shape": "{shape.card}",
      "frame": "{frame.card}",
      "borderColor": "{color.accent.danger}"
    },
    "children": [
      {
        "id": "enrage-badge",
        "kind": "Badge",
        "label": "LETHAL THREAT",
        "overflowPolicy": "ellipsis",
        "props": { "iconId": "skull" },
        "styleTokens": {
          "semantic": "{domain.combat.danger}",
          "fontSize": "{typography.size.xs}"
        }
      }
    ]
  }
}
```

Register via CLI:
```bash
node packages/cli/dist/bin.js add-compound gdt-workspace/compounds/BossEnrageBanner.json
```

---

## 2. Game-Native Layout Topologies (`ScreenNode.layout`)
Avoid flat SaaS CSS grids when building game UIs. Prefer game-native topologies:
- `ArcFan`: Curved card hand (`arcAngleDeg`, `radiusPx`, `hoverLiftPx`)
- `RadialWheel`: Weapon/quick-chat radial selector (`sectorCount`, `innerRadiusPx`, `outerRadiusPx`)
- `AnchorSockets`: Character paper-doll equipment or relic sockets
- `NodeGraph`: Constellation skill trees or roguelike map nodes
- `PerspectiveTilt`: Stylistic 2.5D angled command menus (`rotateYDeg`, `rotateXDeg`)
- `WorldFloatingLayer`: Diegetic damage numbers, target lock reticles, and boss telegraphs

Register a custom screen and add it to the active project flow:
```bash
node packages/cli/dist/bin.js add-screen gdt-workspace/screens/my-custom-hud.json --select
```

Every screen should carry a `behavior` contract (four checks + rule table + control overrides) so the implementation guide can describe focus, commit and restore behavior. Free-form `customHtml`/`customJs` screens need it most. Format and rules: [`implementation-guide.md`](implementation-guide.md).

---

## 3. Authoring a Custom `SituationRecipe`
Recipes define deterministic tracks (`propertyTrack`, `hitstopTrack`, `shakeTrack`, `soundTrack`, `particle Cue`). Register via:
```bash
node packages/cli/dist/bin.js add-recipe gdt-workspace/recipes/parry-riposte-burst.json
```
