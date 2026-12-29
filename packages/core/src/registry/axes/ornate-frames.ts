import type { AxisPreset } from '@gdt/schema';

export const frameCraftedNotch: AxisPreset = {
  id: 'frame-crafted-notch',
  axis: 'frame',
  name: 'Ticket Notch & Tailored Stitch',
  summary: 'Concave ticket-stub corner punches, warm stitched inner border, and perforated tear-off dividers.',
  tags: ['crafted', 'cozy'],
  affinityTags: ['light', 'fantasy'],
  conflictTags: ['scifi', 'tactical'],
  suggestedCompanions: { palette: 'palette-ticket', motion: 'motion-tactile-craft' },
  tokens: {
    shape: {
      panel: { $type: 'game.shape', $value: { silhouette: 'notch', corners: [12, 12, 12, 12] } },
      card: { $type: 'game.shape', $value: { silhouette: 'notch', corners: [9, 9, 9, 9] } },
      button: { $type: 'game.shape', $value: { silhouette: 'rounded', corners: [10, 10, 10, 10] } },
      badge: { $type: 'game.shape', $value: { silhouette: 'notch', corners: [6, 6, 6, 6] } },
    },
    frame: {
      panel: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 2,
          insetOffset: 5,
          innerStrokeStyle: 'stitch',
          innerStrokeOpacity: 0.42,
          ornamentKind: 'tack',
          ornamentSize: 8,
          bottomLipDepth: 4,
          dividerStyle: 'perforated',
        },
      },
      card: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 1.5,
          insetOffset: 4,
          innerStrokeStyle: 'stitch',
          innerStrokeOpacity: 0.34,
          ornamentKind: 'tack',
          ornamentSize: 6,
          bottomLipDepth: 4,
          dividerStyle: 'perforated',
        },
      },
    },
    surface: {
      panel: {
        $type: 'game.surface',
        $value: {
          fill: '{color.surface.panel}',
          pattern: { kind: 'linen', angleDeg: 0, spacingPx: 8, opacity: 0.08 },
          glassBlurPx: 0,
          fallbackFill: '{color.surface.panel}',
          sheenIntensity: 0.08,
        },
      },
    },
  },
};

export const frameGothicFiligree: AxisPreset = {
  id: 'frame-gothic-filigree',
  axis: 'frame',
  name: 'Cast Filigree & Double Inlay',
  summary: 'Ornate double-line metal borders, corner filigree crests, and forged bevel depth.',
  tags: ['fantasy', 'gothic', 'crafted'],
  affinityTags: ['dark'],
  conflictTags: ['minimal', 'scifi', 'pop'],
  suggestedCompanions: { palette: 'palette-iron-gothic', motion: 'motion-weighty-gothic' },
  tokens: {
    shape: {
      panel: { $type: 'game.shape', $value: { silhouette: 'octagon', corners: [10, 10, 10, 10] } },
      card: { $type: 'game.shape', $value: { silhouette: 'octagon', corners: [8, 8, 8, 8] } },
      button: { $type: 'game.shape', $value: { silhouette: 'chamfer', corners: [6, 6, 6, 6] } },
      badge: { $type: 'game.shape', $value: { silhouette: 'octagon', corners: [6, 6, 6, 6] } },
    },
    frame: {
      panel: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 2,
          insetOffset: 5,
          innerStrokeStyle: 'double',
          innerStrokeOpacity: 0.5,
          ornamentKind: 'filigree',
          ornamentSize: 16,
          bottomLipDepth: 5,
          dividerStyle: 'ornateCrest',
        },
      },
      card: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 1.75,
          insetOffset: 4,
          innerStrokeStyle: 'double',
          innerStrokeOpacity: 0.38,
          ornamentKind: 'diamond',
          ornamentSize: 11,
          bottomLipDepth: 5,
          dividerStyle: 'diamondRule',
        },
      },
    },
    surface: {
      panel: {
        $type: 'game.surface',
        $value: {
          fill: '{color.surface.panel}',
          pattern: { kind: 'arcaneGrid', angleDeg: 45, spacingPx: 18, opacity: 0.06 },
          glassBlurPx: 4,
          fallbackFill: '{color.surface.panel}',
          sheenIntensity: 0.22,
        },
      },
    },
  },
};
