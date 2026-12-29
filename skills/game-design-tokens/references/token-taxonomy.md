# Token Taxonomy & 6-Axis Composition Reference

## 1. 7 Archetype Themes (`registry.themes`)
| Theme ID | Aesthetic Direction | Signature Motion & Audio |
| :--- | :--- | :--- |
| `graphite` | Tactical Sci-Fi / Precision HUD | Crisp critical-damped springs, clean digital telemetry clicks |
| `frost` | Ethereal Crystal / Astral RPG | Glass resonance, airy shimmer harmonic synth |
| `ticket` | Cozy Tactile / Paper & Wood | Warm parchment palette, soft organic bounce, wood/paper foley synth |
| `iron-gothic` | Grimdark Relic / Souls-like | Heavy wrought-iron frames, weighty inertia, deep metallic sub-thuds |
| `pop-arcade` | High-Contrast Stylistic / Deckbuilder | Skewed chamfered plates, snappy overshoot springs, punchy arcade synth |
| `celestial-ink` | Eastern Mythic / Ink & Jade | Brush-calligraphy accents, fluid silk motion, pentatonic bell harmonics |
| `retro-pixel` | 16-Bit Pixel Crisp / CRT Handheld | Integer pixel borders, `motion.stepped` (`pixelSnap: 2`, `scaleSteps: 8`), 8-bit chiptune pulse |

## 2. 6 Orthogonal Axes (`axes` in `gdt.project.json`)
1. `palette`: Color mood & perceptual OKLCH contrast (`obsidian-amber`, `glacier-cyan`, `parchment-ink`, `crimson-iron`, `neon-pop`, `jade-gold`, `gb-pocket-olive`, ...)
2. `silhouette`: Corner geometry (`sharp-chamfer`, `rounded-tactile`, `skewed-arcade`, `notched-tech`, `pixel-stepped`, ...)
3. `ornament`: Frame craft (`minimal-hairline`, `double-filigree`, `riveted-plate`, `stitched-cloth`, `ink-brush`, `pixel-dither`, ...)
4. `typography`: Font & numeral tabular discipline (`tech-grotesk`, `serif-mythic`, `rounded-friendly`, `condensed-arcade`, `pixel-bitmap`, ...)
5. `motion`: Physics feel (`crisp-tactical`, `spring-arcade`, `heavy-relic`, `floaty-ethereal`, `stepped-12fps`, `stepped-24fps`, ...)
6. `sound`: Procedural 3-layer WebAudio synth patch (`cyber-chirp`, `crystal-bell`, `paper-wood`, `iron-anvil`, `arcade-pop`, `jade-chime`, `retro-chip-8bit`)

## 3. Fine-Grained Token Overrides (`tokenOverrides`)
When the 5 Vibe Macros (`sharpness`, `ornament`, `weight`, `juice`, `warmth`) need surgical per-token refinement, override individual token paths without breaking references:

```bash
# Override an OKLCH color token via CLI
node packages/cli/dist/bin.js set-token color.accent.primary '{"l":0.76,"c":0.18,"h":55}'

# Override a spring physics token
node packages/cli/dist/bin.js set-token motion.spring.snappy '{"stiffness":460,"damping":24,"mass":0.9}'

# Reset a token override back to theme+macro computed value
node packages/cli/dist/bin.js set-token --reset color.accent.primary
```
