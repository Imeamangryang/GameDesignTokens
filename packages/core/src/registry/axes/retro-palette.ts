import type { AxisPreset } from '@gdt/schema';

export const paletteRetroPhosphor: AxisPreset = {
  id: 'palette-retro-phosphor',
  axis: 'palette',
  name: 'Phosphor CRT & Amber Sprite',
  summary: 'Deep arcade CRT phosphor slate paired with emerald scanline highlights and amber coin glow.',
  tags: ['pixel', 'arcade', 'dark', 'high-contrast'],
  affinityTags: ['crafted', 'tactical'],
  conflictTags: ['glass'],
  suggestedCompanions: {
    frame: 'frame-pixel-stepped',
    typography: 'typo-pixel-mono',
    motion: 'motion-stepped-retro',
    audio: 'audio-chiptune-pulse',
  },
  tokens: {
    color: {
      surface: {
        canvas: { $type: 'color', $value: { l: 0.13, c: 0.022, h: 162, alpha: 1 } },
        panel: { $type: 'color', $value: { l: 0.18, c: 0.026, h: 162, alpha: 0.98 } },
        panelGlass: { $type: 'color', $value: { l: 0.18, c: 0.026, h: 162, alpha: 0.94 } },
        card: { $type: 'color', $value: { l: 0.23, c: 0.032, h: 162, alpha: 0.99 } },
        elevated: { $type: 'color', $value: { l: 0.29, c: 0.038, h: 162, alpha: 1 } },
        inset: { $type: 'color', $value: { l: 0.11, c: 0.02, h: 162, alpha: 0.98 } },
        hudBackplate: { $type: 'color', $value: { l: 0.1, c: 0.018, h: 162, alpha: 0.92 } },
      },
      border: {
        subtle: { $type: 'color', $value: { l: 0.48, c: 0.09, h: 156, alpha: 0.72 } },
        default: { $type: 'color', $value: { l: 0.72, c: 0.14, h: 152, alpha: 0.95 } },
        focus: { $type: 'color', $value: { l: 0.86, c: 0.18, h: 86, alpha: 1, hdrMultiplier: 1.35 } },
      },
      text: {
        primary: { $type: 'color', $value: { l: 0.96, c: 0.024, h: 148, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.8, c: 0.055, h: 154, alpha: 1 } },
        muted: { $type: 'color', $value: { l: 0.62, c: 0.048, h: 156, alpha: 1 } },
        onAccent: { $type: 'color', $value: { l: 0.14, c: 0.028, h: 162, alpha: 1 } },
        halo: { $type: 'color', $value: { l: 0.07, c: 0.016, h: 162, alpha: 0.96 } },
      },
      accent: {
        primary: { $type: 'color', $value: { l: 0.84, c: 0.185, h: 148, alpha: 1, hdrMultiplier: 1.3 } },
        secondary: { $type: 'color', $value: { l: 0.82, c: 0.175, h: 78, alpha: 1, hdrMultiplier: 1.25 } },
      },
    },
  },
};
