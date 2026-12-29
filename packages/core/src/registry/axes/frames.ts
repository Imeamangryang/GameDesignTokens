import type { AxisPreset } from '@gdt/schema';

export const frameTacticalChamfer: AxisPreset = {
  id: 'frame-tactical-chamfer',
  axis: 'frame',
  name: 'Tactical Chamfer & Reticle',
  summary: '45-degree clipped corners, corner reticle brackets, and subtle diagonal scan hatch.',
  tags: ['tactical', 'scifi'],
  affinityTags: ['dark', 'high-contrast'],
  conflictTags: ['cozy', 'gothic'],
  suggestedCompanions: { palette: 'palette-graphite', motion: 'motion-crisp-tactical' },
  tokens: {
    shape: {
      panel: { $type: 'game.shape', $value: { silhouette: 'chamfer', corners: [14, 4, 14, 4] } },
      card: { $type: 'game.shape', $value: { silhouette: 'chamfer', corners: [10, 3, 10, 3] } },
      button: { $type: 'game.shape', $value: { silhouette: 'chamfer', corners: [8, 2, 8, 2] } },
      badge: { $type: 'game.shape', $value: { silhouette: 'chamfer', corners: [5, 5, 5, 5] } },
    },
    frame: {
      panel: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 1.5,
          insetOffset: 4,
          innerStrokeStyle: 'solid',
          innerStrokeOpacity: 0.26,
          ornamentKind: 'bracket',
          ornamentSize: 12,
          bottomLipDepth: 2,
          dividerStyle: 'techTick',
        },
      },
      card: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 1.5,
          insetOffset: 3,
          innerStrokeStyle: 'solid',
          innerStrokeOpacity: 0.2,
          ornamentKind: 'crosshair',
          ornamentSize: 8,
          bottomLipDepth: 3,
          dividerStyle: 'techTick',
        },
      },
    },
    surface: {
      panel: {
        $type: 'game.surface',
        $value: {
          fill: '{color.surface.panel}',
          pattern: { kind: 'diagonalHatch', angleDeg: -45, spacingPx: 10, opacity: 0.07 },
          glassBlurPx: 8,
          fallbackFill: '{color.surface.panel}',
          sheenIntensity: 0.16,
        },
      },
    },
  },
};

export const frameGlassMinimal: AxisPreset = {
  id: 'frame-glass-minimal',
  axis: 'frame',
  name: 'Translucent Aero Rim',
  summary: 'Smooth architectural curves, single root frosted glass pass, and razor-thin specular rims.',
  tags: ['glass', 'minimal'],
  affinityTags: ['scifi', 'light', 'dark'],
  conflictTags: ['pixel', 'gothic'],
  suggestedCompanions: { palette: 'palette-frost', motion: 'motion-silky-glass' },
  tokens: {
    shape: {
      panel: { $type: 'game.shape', $value: { silhouette: 'rounded', corners: [16, 16, 16, 16] } },
      card: { $type: 'game.shape', $value: { silhouette: 'rounded', corners: [12, 12, 12, 12] } },
      button: { $type: 'game.shape', $value: { silhouette: 'rounded', corners: [10, 10, 10, 10] } },
      badge: { $type: 'game.shape', $value: { silhouette: 'rounded', corners: [99, 99, 99, 99] } },
    },
    frame: {
      panel: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 1,
          insetOffset: 2,
          innerStrokeStyle: 'solid',
          innerStrokeOpacity: 0.18,
          ornamentKind: 'none',
          ornamentSize: 0,
          bottomLipDepth: 1,
          dividerStyle: 'line',
        },
      },
      card: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 1,
          insetOffset: 2,
          innerStrokeStyle: 'none',
          innerStrokeOpacity: 0,
          ornamentKind: 'none',
          ornamentSize: 0,
          bottomLipDepth: 2,
          dividerStyle: 'line',
        },
      },
    },
    surface: {
      panel: {
        $type: 'game.surface',
        $value: {
          fill: '{color.surface.panelGlass}',
          pattern: { kind: 'none', angleDeg: 0, spacingPx: 12, opacity: 0 },
          glassBlurPx: 16,
          fallbackFill: '{color.surface.panel}',
          sheenIntensity: 0.34,
        },
      },
    },
  },
};

export const frameArcadeSkew: AxisPreset = {
  id: 'frame-arcade-skew',
  axis: 'frame',
  name: 'Kinetic Skew & Tactile Lip',
  summary: 'Forward-leaning kinetic parallelograms with bold comic/arcade bottom lips and halftone energy.',
  tags: ['arcade', 'pop'],
  affinityTags: ['high-contrast'],
  conflictTags: ['gothic', 'minimal', 'eastern'],
  suggestedCompanions: { palette: 'palette-pop-arcade', motion: 'motion-bouncy-arcade' },
  tokens: {
    shape: {
      panel: { $type: 'game.shape', $value: { silhouette: 'rounded', corners: [14, 14, 14, 14] } },
      card: { $type: 'game.shape', $value: { silhouette: 'rounded', corners: [14, 14, 14, 14] } },
      button: { $type: 'game.shape', $value: { silhouette: 'skew', corners: [8, 8, 8, 8], skewDeg: -8 } },
      badge: { $type: 'game.shape', $value: { silhouette: 'skew', corners: [6, 6, 6, 6], skewDeg: -10 } },
    },
    frame: {
      panel: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 2.5,
          insetOffset: 4,
          innerStrokeStyle: 'dashed',
          innerStrokeOpacity: 0.32,
          ornamentKind: 'diamond',
          ornamentSize: 11,
          bottomLipDepth: 6,
          dividerStyle: 'diamondRule',
        },
      },
      card: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 2.5,
          insetOffset: 3,
          innerStrokeStyle: 'solid',
          innerStrokeOpacity: 0.28,
          ornamentKind: 'diamond',
          ornamentSize: 9,
          bottomLipDepth: 6,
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
          bottomLipDepth: 5,
          dividerStyle: 'line',
        },
      },
    },
    surface: {
      panel: {
        $type: 'game.surface',
        $value: {
          fill: '{color.surface.panel}',
          pattern: { kind: 'halftone', angleDeg: 15, spacingPx: 12, opacity: 0.08 },
          glassBlurPx: 6,
          fallbackFill: '{color.surface.panel}',
          sheenIntensity: 0.32,
        },
      },
    },
  },
};

export const frameEasternOctagon: AxisPreset = {
  id: 'frame-eastern-octagon',
  axis: 'frame',
  name: 'Lattice Octagon & Jade Knot',
  summary: 'Poetic octagonal window proportions, jade diamond rules, and calm ink-wash translucency.',
  tags: ['eastern', 'fantasy', 'crafted'],
  affinityTags: ['dark', 'light'],
  conflictTags: ['arcade', 'scifi'],
  suggestedCompanions: { palette: 'palette-celestial-ink', audio: 'audio-jade-bell' },
  tokens: {
    shape: {
      panel: { $type: 'game.shape', $value: { silhouette: 'octagon', corners: [14, 14, 14, 14] } },
      card: { $type: 'game.shape', $value: { silhouette: 'octagon', corners: [10, 10, 10, 10] } },
      button: { $type: 'game.shape', $value: { silhouette: 'octagon', corners: [8, 8, 8, 8] } },
      badge: { $type: 'game.shape', $value: { silhouette: 'octagon', corners: [6, 6, 6, 6] } },
    },
    frame: {
      panel: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 1.5,
          insetOffset: 5,
          innerStrokeStyle: 'solid',
          innerStrokeOpacity: 0.36,
          ornamentKind: 'rune',
          ornamentSize: 13,
          bottomLipDepth: 3,
          dividerStyle: 'diamondRule',
        },
      },
      card: {
        $type: 'game.frame',
        $value: {
          strokeWidth: 1.5,
          insetOffset: 4,
          innerStrokeStyle: 'solid',
          innerStrokeOpacity: 0.28,
          ornamentKind: 'diamond',
          ornamentSize: 10,
          bottomLipDepth: 3,
          dividerStyle: 'diamondRule',
        },
      },
    },
    surface: {
      panel: {
        $type: 'game.surface',
        $value: {
          fill: '{color.surface.panel}',
          pattern: { kind: 'linen', angleDeg: 0, spacingPx: 14, opacity: 0.05 },
          glassBlurPx: 8,
          fallbackFill: '{color.surface.panel}',
          sheenIntensity: 0.2,
        },
      },
    },
  },
};
