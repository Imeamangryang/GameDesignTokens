import type { AxisPreset } from '@gdt/schema';

export const paletteCyberChrome: AxisPreset = {
  id: 'palette-cyber-chrome',
  axis: 'palette',
  name: 'Cyber Neon Hologram',
  summary: 'Deep midnight indigo paired with electric cyan & hyper-magenta holographic accents.',
  tags: ['tactical', 'scifi', 'dark', 'high-contrast'],
  affinityTags: ['minimal'],
  conflictTags: ['cozy', 'gothic'],
  suggestedCompanions: {
    frame: 'frame-tactical-chamfer',
    typography: 'typo-tech-grotesk',
    audio: 'audio-tactical-digital',
  },
  tokens: {
    color: {
      surface: {
        canvas: { $type: 'color', $value: { l: 0.12, c: 0.032, h: 278, alpha: 1 } },
        panel: { $type: 'color', $value: { l: 0.18, c: 0.038, h: 276, alpha: 0.94 } },
        panelGlass: { $type: 'color', $value: { l: 0.19, c: 0.04, h: 276, alpha: 0.78 } },
        card: { $type: 'color', $value: { l: 0.23, c: 0.042, h: 276, alpha: 0.96 } },
        elevated: { $type: 'color', $value: { l: 0.28, c: 0.045, h: 276, alpha: 0.98 } },
        inset: { $type: 'color', $value: { l: 0.1, c: 0.028, h: 278, alpha: 0.92 } },
        hudBackplate: { $type: 'color', $value: { l: 0.09, c: 0.025, h: 278, alpha: 0.85 } },
      },
      border: {
        subtle: { $type: 'color', $value: { l: 0.45, c: 0.09, h: 205, alpha: 0.5 } },
        default: { $type: 'color', $value: { l: 0.68, c: 0.14, h: 200, alpha: 0.8 } },
        focus: { $type: 'color', $value: { l: 0.86, c: 0.17, h: 196, alpha: 1, hdrMultiplier: 1.4 } },
      },
      text: {
        primary: { $type: 'color', $value: { l: 0.96, c: 0.014, h: 210, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.78, c: 0.035, h: 220, alpha: 1 } },
        muted: { $type: 'color', $value: { l: 0.6, c: 0.03, h: 240, alpha: 1 } },
        onAccent: { $type: 'color', $value: { l: 0.13, c: 0.03, h: 275, alpha: 1 } },
        halo: { $type: 'color', $value: { l: 0.06, c: 0.02, h: 278, alpha: 0.94 } },
      },
      accent: {
        primary: { $type: 'color', $value: { l: 0.84, c: 0.165, h: 196, alpha: 1, hdrMultiplier: 1.35 } },
        secondary: { $type: 'color', $value: { l: 0.72, c: 0.22, h: 338, alpha: 1 } },
      },
    },
  },
};

export const paletteRoyalParchment: AxisPreset = {
  id: 'palette-royal-parchment',
  axis: 'palette',
  name: 'Royal Chronicle & Gold Crest',
  summary: 'Sunlit ivory vellum, royal sapphire heraldry, and engraved crimson-bronze accents for grand strategy & RPGs.',
  tags: ['crafted', 'fantasy', 'light'],
  affinityTags: ['eastern'],
  conflictTags: ['scifi', 'pixel'],
  suggestedCompanions: {
    frame: 'frame-eastern-octagon',
    typography: 'typo-classic-serif',
    audio: 'audio-jade-bell',
  },
  tokens: {
    color: {
      surface: {
        canvas: { $type: 'color', $value: { l: 0.9, c: 0.024, h: 88, alpha: 1 } },
        panel: { $type: 'color', $value: { l: 0.95, c: 0.018, h: 90, alpha: 0.97 } },
        panelGlass: { $type: 'color', $value: { l: 0.95, c: 0.018, h: 90, alpha: 0.88 } },
        card: { $type: 'color', $value: { l: 0.98, c: 0.012, h: 92, alpha: 0.99 } },
        elevated: { $type: 'color', $value: { l: 0.99, c: 0.008, h: 92, alpha: 1 } },
        inset: { $type: 'color', $value: { l: 0.87, c: 0.026, h: 86, alpha: 0.95 } },
        hudBackplate: { $type: 'color', $value: { l: 0.94, c: 0.02, h: 88, alpha: 0.91 } },
      },
      border: {
        subtle: { $type: 'color', $value: { l: 0.68, c: 0.05, h: 78, alpha: 0.55 } },
        default: { $type: 'color', $value: { l: 0.5, c: 0.07, h: 74, alpha: 0.8 } },
        focus: { $type: 'color', $value: { l: 0.46, c: 0.16, h: 258, alpha: 1 } },
      },
      text: {
        primary: { $type: 'color', $value: { l: 0.2, c: 0.032, h: 260, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.38, c: 0.03, h: 258, alpha: 1 } },
        muted: { $type: 'color', $value: { l: 0.5, c: 0.025, h: 70, alpha: 1 } },
        onAccent: { $type: 'color', $value: { l: 0.98, c: 0.008, h: 90, alpha: 1 } },
        halo: { $type: 'color', $value: { l: 0.97, c: 0.01, h: 90, alpha: 0.93 } },
      },
      accent: {
        primary: { $type: 'color', $value: { l: 0.45, c: 0.165, h: 258, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.5, c: 0.15, h: 52, alpha: 1 } },
      },
    },
  },
};

export const paletteCandyCasual: AxisPreset = {
  id: 'palette-candy-casual',
  axis: 'palette',
  name: 'Jelly Pop Casual',
  summary: 'Bright cloud-white surfaces with vibrant berry coral and sky mint accents for cheerful casual & party games.',
  tags: ['pop', 'cozy', 'light'],
  affinityTags: ['arcade', 'crafted'],
  conflictTags: ['gothic', 'scifi'],
  suggestedCompanions: {
    frame: 'frame-crafted-notch',
    typography: 'typo-editorial-craft',
    audio: 'audio-arcade-chip',
  },
  tokens: {
    color: {
      surface: {
        canvas: { $type: 'color', $value: { l: 0.92, c: 0.018, h: 230, alpha: 1 } },
        panel: { $type: 'color', $value: { l: 0.96, c: 0.012, h: 230, alpha: 0.97 } },
        panelGlass: { $type: 'color', $value: { l: 0.96, c: 0.012, h: 230, alpha: 0.88 } },
        card: { $type: 'color', $value: { l: 0.99, c: 0.006, h: 230, alpha: 0.99 } },
        elevated: { $type: 'color', $value: { l: 1.0, c: 0.0, h: 0, alpha: 1 } },
        inset: { $type: 'color', $value: { l: 0.89, c: 0.022, h: 235, alpha: 0.95 } },
        hudBackplate: { $type: 'color', $value: { l: 0.95, c: 0.014, h: 230, alpha: 0.91 } },
      },
      border: {
        subtle: { $type: 'color', $value: { l: 0.72, c: 0.04, h: 245, alpha: 0.55 } },
        default: { $type: 'color', $value: { l: 0.54, c: 0.06, h: 250, alpha: 0.78 } },
        focus: { $type: 'color', $value: { l: 0.52, c: 0.21, h: 16, alpha: 1 } },
      },
      text: {
        primary: { $type: 'color', $value: { l: 0.21, c: 0.035, h: 265, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.39, c: 0.035, h: 265, alpha: 1 } },
        muted: { $type: 'color', $value: { l: 0.51, c: 0.028, h: 260, alpha: 1 } },
        onAccent: { $type: 'color', $value: { l: 0.98, c: 0.008, h: 90, alpha: 1 } },
        halo: { $type: 'color', $value: { l: 0.97, c: 0.008, h: 230, alpha: 0.93 } },
      },
      accent: {
        primary: { $type: 'color', $value: { l: 0.5, c: 0.2, h: 16, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.48, c: 0.15, h: 215, alpha: 1 } },
      },
    },
  },
};

export const paletteSurvivalIndustrial: AxisPreset = {
  id: 'palette-survival-industrial',
  axis: 'palette',
  name: 'Rust & Hazard Industrial',
  summary: 'Weathered olive-charcoal steel with hazard orange & phosphor olive telemetry for survival/extraction games.',
  tags: ['tactical', 'crafted', 'dark', 'high-contrast'],
  affinityTags: ['scifi'],
  conflictTags: ['cozy', 'pop'],
  suggestedCompanions: {
    frame: 'frame-tactical-chamfer',
    typography: 'typo-tech-grotesk',
    audio: 'audio-tactical-digital',
  },
  tokens: {
    color: {
      surface: {
        canvas: { $type: 'color', $value: { l: 0.14, c: 0.015, h: 105, alpha: 1 } },
        panel: { $type: 'color', $value: { l: 0.19, c: 0.018, h: 102, alpha: 0.95 } },
        panelGlass: { $type: 'color', $value: { l: 0.19, c: 0.018, h: 102, alpha: 0.8 } },
        card: { $type: 'color', $value: { l: 0.24, c: 0.02, h: 100, alpha: 0.97 } },
        elevated: { $type: 'color', $value: { l: 0.29, c: 0.022, h: 98, alpha: 0.98 } },
        inset: { $type: 'color', $value: { l: 0.11, c: 0.012, h: 105, alpha: 0.93 } },
        hudBackplate: { $type: 'color', $value: { l: 0.1, c: 0.012, h: 105, alpha: 0.85 } },
      },
      border: {
        subtle: { $type: 'color', $value: { l: 0.4, c: 0.03, h: 85, alpha: 0.55 } },
        default: { $type: 'color', $value: { l: 0.54, c: 0.045, h: 72, alpha: 0.82 } },
        focus: { $type: 'color', $value: { l: 0.78, c: 0.18, h: 52, alpha: 1, hdrMultiplier: 1.25 } },
      },
      text: {
        primary: { $type: 'color', $value: { l: 0.94, c: 0.016, h: 95, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.76, c: 0.022, h: 95, alpha: 1 } },
        muted: { $type: 'color', $value: { l: 0.58, c: 0.02, h: 95, alpha: 1 } },
        onAccent: { $type: 'color', $value: { l: 0.13, c: 0.02, h: 60, alpha: 1 } },
        halo: { $type: 'color', $value: { l: 0.07, c: 0.01, h: 100, alpha: 0.94 } },
      },
      accent: {
        primary: { $type: 'color', $value: { l: 0.76, c: 0.175, h: 52, alpha: 1, hdrMultiplier: 1.2 } },
        secondary: { $type: 'color', $value: { l: 0.78, c: 0.13, h: 132, alpha: 1 } },
      },
    },
  },
};

export const paletteMinimalNordic: AxisPreset = {
  id: 'palette-minimal-nordic',
  axis: 'palette',
  name: 'Nordic Daylight Slate',
  summary: 'Ultra-clean architectural mist white, slate charcoal typography, and calm teal accents for modern indie/puzzle games.',
  tags: ['minimal', 'glass', 'light'],
  affinityTags: ['cozy', 'tactical'],
  conflictTags: ['gothic', 'pixel'],
  suggestedCompanions: {
    frame: 'frame-glass-minimal',
    typography: 'typo-clean-geometric',
    audio: 'audio-crystal-harmonic',
  },
  tokens: {
    color: {
      surface: {
        canvas: { $type: 'color', $value: { l: 0.92, c: 0.008, h: 240, alpha: 1 } },
        panel: { $type: 'color', $value: { l: 0.96, c: 0.006, h: 240, alpha: 0.96 } },
        panelGlass: { $type: 'color', $value: { l: 0.96, c: 0.006, h: 240, alpha: 0.86 } },
        card: { $type: 'color', $value: { l: 0.99, c: 0.004, h: 240, alpha: 0.99 } },
        elevated: { $type: 'color', $value: { l: 1.0, c: 0.0, h: 0, alpha: 1 } },
        inset: { $type: 'color', $value: { l: 0.89, c: 0.01, h: 240, alpha: 0.94 } },
        hudBackplate: { $type: 'color', $value: { l: 0.95, c: 0.006, h: 240, alpha: 0.91 } },
      },
      border: {
        subtle: { $type: 'color', $value: { l: 0.74, c: 0.015, h: 240, alpha: 0.55 } },
        default: { $type: 'color', $value: { l: 0.56, c: 0.02, h: 240, alpha: 0.78 } },
        focus: { $type: 'color', $value: { l: 0.48, c: 0.13, h: 196, alpha: 1 } },
      },
      text: {
        primary: { $type: 'color', $value: { l: 0.19, c: 0.018, h: 250, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.38, c: 0.02, h: 250, alpha: 1 } },
        muted: { $type: 'color', $value: { l: 0.5, c: 0.018, h: 250, alpha: 1 } },
        onAccent: { $type: 'color', $value: { l: 0.98, c: 0.006, h: 240, alpha: 1 } },
        halo: { $type: 'color', $value: { l: 0.97, c: 0.005, h: 240, alpha: 0.93 } },
      },
      accent: {
        primary: { $type: 'color', $value: { l: 0.47, c: 0.125, h: 196, alpha: 1 } },
        secondary: { $type: 'color', $value: { l: 0.48, c: 0.14, h: 268, alpha: 1 } },
      },
    },
  },
};
