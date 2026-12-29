import type { AxisPreset } from '@gdt/schema';

export const framePixelStepped: AxisPreset = {
  id: 'frame-pixel-stepped',
  axis: 'frame',
  name: 'Stepped Pixel Border & Scanline',
  summary: 'Zero-blur stepped corner Staircases, 2px crisp double inlays, tactile 4px sprite lips, and CRT scanlines.',
  tags: ['pixel', 'crafted'],
  affinityTags: ['arcade', 'dark', 'high-contrast'],
  conflictTags: ['glass'],
  suggestedCompanions: {
    palette: 'palette-retro-phosphor',
    typography: 'typo-pixel-mono',
    motion: 'motion-stepped-retro',
    audio: 'audio-chiptune-pulse',
  },
  tokens: {
    shape: {
      panel: { $type: 'game.shape', $value: { silhouette: 'notch', corners: [6, 6, 6, 6] } },
      card: { $type: 'game.shape', $value: { silhouette: 'notch', corners: [4, 4, 4, 4] } },
      button: { $type: 'game.shape', $value: { silhouette: 'rect', corners: [0, 0, 0, 0] } },
      badge: { $type: 'game.shape', $value: { silhouette: 'rect', corners: [0, 0, 0, 0] } },
    },
    frame: {
      panel: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 2,
          insetOffset: 4,
          innerStrokeStyle: 'double',
          innerStrokeOpacity: 0.55,
          ornamentKind: 'stepped',
          ornamentSize: 10,
          bottomLipDepth: 4,
          dividerStyle: 'techTick',
        },
      },
      card: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 2,
          insetOffset: 3,
          innerStrokeStyle: 'solid',
          innerStrokeOpacity: 0.42,
          ornamentKind: 'stepped',
          ornamentSize: 8,
          bottomLipDepth: 4,
          dividerStyle: 'line',
        },
      },
      button: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 2,
          insetOffset: 2,
          innerStrokeStyle: 'none',
          innerStrokeOpacity: 0,
          ornamentKind: 'none',
          ornamentSize: 0,
          bottomLipDepth: 4,
          dividerStyle: 'line',
        },
      },
    },
    surface: {
      panel: {
        $type: 'game.surface',
        $value: {
          fill: '{color.surface.panel}',
          pattern: { kind: 'scanline', angleDeg: 0, spacingPx: 4, opacity: 0.12 },
          glassBlurPx: 0,
          fallbackFill: '{color.surface.panel}',
          sheenIntensity: 0.08,
        },
      },
    },
  },
};
