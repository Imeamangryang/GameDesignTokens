import type { AxisPreset } from '@gdt/schema';

export const paletteGraphite: AxisPreset = {
  id: 'palette-graphite',
  axis: 'palette',
  name: 'Graphite Signal',
  summary: 'Matte tactical carbon slate paired with high-visibility amber & telemetry cyan.',
  tags: ['tactical', 'scifi', 'dark', 'high-contrast'],
  affinityTags: ['minimal', 'sharp' as never],
  conflictTags: ['cozy'],
  suggestedCompanions: {
    frame: 'frame-tactical-chamfer',
    typography: 'typo-tech-grotesk',
    audio: 'audio-tactical-digital',
  },
  tokens: {
    color: {
      surface: {
        canvas: { $type: 'color', $value: { l: 0.13, c: 0.012, h: 252, alpha: 1 } },
        panel: { $type: 'color', $value: { l: 0.19, c: 0.015, h: 252, alpha: 0.95 } },
        panelGlass: { $type: 'color', $value: { l: 0.19, c: 0.018, h: 252, alpha: 0.78 } },
        card: { $type: 'color', $value: { l: 0.24, c: 0.018, h: 252, alpha: 0.97 } },
        elevated: { $type: 'color', $value: { l: 0.29, c: 0.022, h: 252, alpha: 0.98 } },
        inset: { $type: 'color', $value: { l: 0.11, c: 0.01, h: 252, alpha: 0.92 } },
        hudBackplate: { $type: 'color', $value: { l: 0.09, c: 0.01, h: 252, alpha: 0.84 } },
      },
      border: {
        subtle: { $type: 'color', $value: { l: 0.36, c: 0.02, h: 252, alpha: 0.55 } },
        default: { $type: 'color', $value: { l: 0.48, c: 0.025, h: 252, alpha: 0.82 } },
        focus: { $type: 'color', $value: { l: 0.83, c: 0.165, h: 76, alpha: 1, hdrMultiplier: 1.3 } },
      },
      text: {
        primary: { $type: 'color', $value: { l: 0.95, c: 0.008, h: 252, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.76, c: 0.016, h: 252, alpha: 1 } },
        muted: { $type: 'color', $value: { l: 0.58, c: 0.016, h: 252, alpha: 1 } },
        onAccent: { $type: 'color', $value: { l: 0.14, c: 0.02, h: 252, alpha: 1 } },
        halo: { $type: 'color', $value: { l: 0.06, c: 0.01, h: 252, alpha: 0.94 } },
      },
      accent: {
        primary: { $type: 'color', $value: { l: 0.8, c: 0.168, h: 74, alpha: 1, hdrMultiplier: 1.25 } },
        secondary: { $type: 'color', $value: { l: 0.76, c: 0.14, h: 206, alpha: 1 } },
      },
    },
  },
};

export const paletteFrost: AxisPreset = {
  id: 'palette-frost',
  axis: 'palette',
  name: 'Frost Aether',
  summary: 'Crystalline deep-ice glass surfaces with luminous glacial cyan & silver keylines.',
  tags: ['glass', 'minimal', 'scifi', 'dark'],
  affinityTags: ['tactical', 'eastern'],
  conflictTags: ['gothic'],
  suggestedCompanions: {
    frame: 'frame-glass-minimal',
    typography: 'typo-clean-geometric',
    audio: 'audio-crystal-harmonic',
  },
  tokens: {
    color: {
      surface: {
        canvas: { $type: 'color', $value: { l: 0.15, c: 0.028, h: 235, alpha: 1 } },
        panel: { $type: 'color', $value: { l: 0.21, c: 0.032, h: 235, alpha: 0.86 } },
        panelGlass: { $type: 'color', $value: { l: 0.22, c: 0.035, h: 235, alpha: 0.68 } },
        card: { $type: 'color', $value: { l: 0.26, c: 0.034, h: 235, alpha: 0.9 } },
        elevated: { $type: 'color', $value: { l: 0.32, c: 0.038, h: 235, alpha: 0.94 } },
        inset: { $type: 'color', $value: { l: 0.13, c: 0.025, h: 235, alpha: 0.86 } },
        hudBackplate: { $type: 'color', $value: { l: 0.11, c: 0.024, h: 235, alpha: 0.78 } },
      },
      border: {
        subtle: { $type: 'color', $value: { l: 0.56, c: 0.05, h: 220, alpha: 0.4 } },
        default: { $type: 'color', $value: { l: 0.7, c: 0.07, h: 215, alpha: 0.65 } },
        focus: { $type: 'color', $value: { l: 0.86, c: 0.14, h: 204, alpha: 1, hdrMultiplier: 1.35 } },
      },
      text: {
        primary: { $type: 'color', $value: { l: 0.96, c: 0.012, h: 225, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.79, c: 0.028, h: 225, alpha: 1 } },
        muted: { $type: 'color', $value: { l: 0.62, c: 0.028, h: 225, alpha: 1 } },
        onAccent: { $type: 'color', $value: { l: 0.15, c: 0.03, h: 235, alpha: 1 } },
        halo: { $type: 'color', $value: { l: 0.08, c: 0.02, h: 235, alpha: 0.9 } },
      },
      accent: {
        primary: { $type: 'color', $value: { l: 0.82, c: 0.145, h: 204, alpha: 1, hdrMultiplier: 1.25 } },
        secondary: { $type: 'color', $value: { l: 0.78, c: 0.13, h: 265, alpha: 1 } },
      },
    },
  },
};

export const paletteTicket: AxisPreset = {
  id: 'palette-ticket',
  axis: 'palette',
  name: 'Ticket Cotton & Stamp',
  summary: 'Tactile warm cotton paper stock with espresso ink typography and vermilion stamp accents.',
  tags: ['crafted', 'cozy', 'light'],
  affinityTags: ['fantasy', 'pop'],
  conflictTags: ['scifi', 'gothic'],
  suggestedCompanions: {
    frame: 'frame-crafted-notch',
    typography: 'typo-editorial-craft',
    audio: 'audio-paper-stamp',
  },
  tokens: {
    color: {
      surface: {
        canvas: { $type: 'color', $value: { l: 0.88, c: 0.026, h: 82, alpha: 1 } },
        panel: { $type: 'color', $value: { l: 0.94, c: 0.022, h: 84, alpha: 0.97 } },
        panelGlass: { $type: 'color', $value: { l: 0.94, c: 0.022, h: 84, alpha: 0.86 } },
        card: { $type: 'color', $value: { l: 0.97, c: 0.016, h: 85, alpha: 0.99 } },
        elevated: { $type: 'color', $value: { l: 0.99, c: 0.01, h: 85, alpha: 1 } },
        inset: { $type: 'color', $value: { l: 0.86, c: 0.028, h: 80, alpha: 0.95 } },
        hudBackplate: { $type: 'color', $value: { l: 0.93, c: 0.022, h: 84, alpha: 0.9 } },
      },
      border: {
        subtle: { $type: 'color', $value: { l: 0.68, c: 0.035, h: 72, alpha: 0.55 } },
        default: { $type: 'color', $value: { l: 0.48, c: 0.04, h: 65, alpha: 0.78 } },
        focus: { $type: 'color', $value: { l: 0.52, c: 0.19, h: 32, alpha: 1 } },
      },
      text: {
        primary: { $type: 'color', $value: { l: 0.22, c: 0.03, h: 55, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.4, c: 0.032, h: 58, alpha: 1 } },
        muted: { $type: 'color', $value: { l: 0.52, c: 0.028, h: 62, alpha: 1 } },
        onAccent: { $type: 'color', $value: { l: 0.97, c: 0.01, h: 85, alpha: 1 } },
        halo: { $type: 'color', $value: { l: 0.96, c: 0.012, h: 84, alpha: 0.92 } },
      },
      accent: {
        primary: { $type: 'color', $value: { l: 0.5, c: 0.19, h: 30, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.48, c: 0.12, h: 162, alpha: 1 } },
      },
    },
  },
};

export const paletteIronGothic: AxisPreset = {
  id: 'palette-iron-gothic',
  axis: 'palette',
  name: 'Obsidian & Tarnished Gold',
  summary: 'Cathedral obsidian stone, antique brass leaf, and solemn crimson embers.',
  tags: ['fantasy', 'gothic', 'dark'],
  affinityTags: ['crafted', 'eastern'],
  conflictTags: ['pop', 'scifi'],
  suggestedCompanions: {
    frame: 'frame-gothic-filigree',
    typography: 'typo-classic-serif',
    audio: 'audio-iron-clang',
  },
  tokens: {
    color: {
      surface: {
        canvas: { $type: 'color', $value: { l: 0.12, c: 0.012, h: 45, alpha: 1 } },
        panel: { $type: 'color', $value: { l: 0.17, c: 0.016, h: 45, alpha: 0.96 } },
        panelGlass: { $type: 'color', $value: { l: 0.17, c: 0.016, h: 45, alpha: 0.84 } },
        card: { $type: 'color', $value: { l: 0.22, c: 0.02, h: 48, alpha: 0.98 } },
        elevated: { $type: 'color', $value: { l: 0.27, c: 0.024, h: 52, alpha: 0.99 } },
        inset: { $type: 'color', $value: { l: 0.1, c: 0.01, h: 42, alpha: 0.94 } },
        hudBackplate: { $type: 'color', $value: { l: 0.09, c: 0.01, h: 42, alpha: 0.86 } },
      },
      border: {
        subtle: { $type: 'color', $value: { l: 0.42, c: 0.055, h: 78, alpha: 0.55 } },
        default: { $type: 'color', $value: { l: 0.62, c: 0.095, h: 80, alpha: 0.82 } },
        focus: { $type: 'color', $value: { l: 0.82, c: 0.145, h: 82, alpha: 1, hdrMultiplier: 1.3 } },
      },
      text: {
        primary: { $type: 'color', $value: { l: 0.93, c: 0.022, h: 82, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.74, c: 0.035, h: 78, alpha: 1 } },
        muted: { $type: 'color', $value: { l: 0.56, c: 0.03, h: 72, alpha: 1 } },
        onAccent: { $type: 'color', $value: { l: 0.14, c: 0.02, h: 45, alpha: 1 } },
        halo: { $type: 'color', $value: { l: 0.06, c: 0.01, h: 42, alpha: 0.95 } },
      },
      accent: {
        primary: { $type: 'color', $value: { l: 0.78, c: 0.135, h: 80, alpha: 1, hdrMultiplier: 1.2 } },
        secondary: { $type: 'color', $value: { l: 0.58, c: 0.19, h: 24, alpha: 1 } },
      },
    },
  },
};

export const palettePopArcade: AxisPreset = {
  id: 'palette-pop-arcade',
  axis: 'palette',
  name: 'Hyper Arcade Velvet',
  summary: 'Midnight indigo casino felt energized by electric gold and hyper-pop coral.',
  tags: ['arcade', 'pop', 'dark', 'high-contrast'],
  affinityTags: ['pixel'],
  conflictTags: ['gothic', 'minimal'],
  suggestedCompanions: {
    frame: 'frame-arcade-skew',
    typography: 'typo-arcade-display',
    audio: 'audio-arcade-chip',
  },
  tokens: {
    color: {
      surface: {
        canvas: { $type: 'color', $value: { l: 0.15, c: 0.055, h: 285, alpha: 1 } },
        panel: { $type: 'color', $value: { l: 0.21, c: 0.062, h: 285, alpha: 0.96 } },
        panelGlass: { $type: 'color', $value: { l: 0.21, c: 0.062, h: 285, alpha: 0.84 } },
        card: { $type: 'color', $value: { l: 0.27, c: 0.068, h: 285, alpha: 0.98 } },
        elevated: { $type: 'color', $value: { l: 0.33, c: 0.075, h: 285, alpha: 0.99 } },
        inset: { $type: 'color', $value: { l: 0.12, c: 0.048, h: 285, alpha: 0.94 } },
        hudBackplate: { $type: 'color', $value: { l: 0.11, c: 0.045, h: 285, alpha: 0.86 } },
      },
      border: {
        subtle: { $type: 'color', $value: { l: 0.46, c: 0.09, h: 292, alpha: 0.65 } },
        default: { $type: 'color', $value: { l: 0.66, c: 0.14, h: 315, alpha: 0.88 } },
        focus: { $type: 'color', $value: { l: 0.86, c: 0.18, h: 88, alpha: 1, hdrMultiplier: 1.4 } },
      },
      text: {
        primary: { $type: 'color', $value: { l: 0.97, c: 0.012, h: 285, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.8, c: 0.04, h: 285, alpha: 1 } },
        muted: { $type: 'color', $value: { l: 0.62, c: 0.045, h: 285, alpha: 1 } },
        onAccent: { $type: 'color', $value: { l: 0.15, c: 0.04, h: 285, alpha: 1 } },
        halo: { $type: 'color', $value: { l: 0.08, c: 0.03, h: 285, alpha: 0.94 } },
      },
      accent: {
        primary: { $type: 'color', $value: { l: 0.84, c: 0.18, h: 86, alpha: 1, hdrMultiplier: 1.35 } },
        secondary: { $type: 'color', $value: { l: 0.7, c: 0.23, h: 345, alpha: 1, hdrMultiplier: 1.3 } },
      },
    },
  },
};

export const paletteCelestialInk: AxisPreset = {
  id: 'palette-celestial-ink',
  axis: 'palette',
  name: 'Celestial Sumi & Jade',
  summary: 'Deep sumi-ink charcoal balanced by luminous celadon jade and cinnabar seal accents.',
  tags: ['eastern', 'fantasy', 'dark'],
  affinityTags: ['crafted', 'glass'],
  conflictTags: ['pop', 'scifi'],
  suggestedCompanions: {
    frame: 'frame-eastern-octagon',
    typography: 'typo-classic-serif',
    audio: 'audio-jade-bell',
  },
  tokens: {
    color: {
      surface: {
        canvas: { $type: 'color', $value: { l: 0.14, c: 0.016, h: 195, alpha: 1 } },
        panel: { $type: 'color', $value: { l: 0.19, c: 0.02, h: 195, alpha: 0.94 } },
        panelGlass: { $type: 'color', $value: { l: 0.19, c: 0.02, h: 195, alpha: 0.78 } },
        card: { $type: 'color', $value: { l: 0.24, c: 0.024, h: 195, alpha: 0.96 } },
        elevated: { $type: 'color', $value: { l: 0.29, c: 0.028, h: 195, alpha: 0.98 } },
        inset: { $type: 'color', $value: { l: 0.11, c: 0.014, h: 195, alpha: 0.92 } },
        hudBackplate: { $type: 'color', $value: { l: 0.1, c: 0.014, h: 195, alpha: 0.82 } },
      },
      border: {
        subtle: { $type: 'color', $value: { l: 0.44, c: 0.05, h: 175, alpha: 0.5 } },
        default: { $type: 'color', $value: { l: 0.64, c: 0.085, h: 172, alpha: 0.78 } },
        focus: { $type: 'color', $value: { l: 0.83, c: 0.145, h: 168, alpha: 1, hdrMultiplier: 1.3 } },
      },
      text: {
        primary: { $type: 'color', $value: { l: 0.95, c: 0.015, h: 92, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.77, c: 0.026, h: 165, alpha: 1 } },
        muted: { $type: 'color', $value: { l: 0.59, c: 0.024, h: 170, alpha: 1 } },
        onAccent: { $type: 'color', $value: { l: 0.14, c: 0.02, h: 195, alpha: 1 } },
        halo: { $type: 'color', $value: { l: 0.07, c: 0.012, h: 195, alpha: 0.94 } },
      },
      accent: {
        primary: { $type: 'color', $value: { l: 0.8, c: 0.145, h: 168, alpha: 1, hdrMultiplier: 1.25 } },
        secondary: { $type: 'color', $value: { l: 0.62, c: 0.2, h: 28, alpha: 1 } },
      },
    },
  },
};
