import type { AxisPreset } from '@gdt/schema';

export const typoTechGrotesk: AxisPreset = {
  id: 'typo-tech-grotesk',
  axis: 'typography',
  name: 'Condensed Tactical Grotesk',
  summary: 'High-impact geometric display numerals paired with crisp UI sans.',
  tags: ['tactical', 'scifi'],
  affinityTags: ['minimal', 'high-contrast'],
  conflictTags: ['cozy', 'gothic'],
  tokens: {
    typography: {
      family: {
        display: {
          $type: 'fontFamily',
          $value: ['Bahnschrift', 'Rajdhani', 'Pretendard', 'Segoe UI', 'sans-serif'],
        },
        ui: {
          $type: 'fontFamily',
          $value: ['Pretendard', 'Segoe UI', 'Inter', 'sans-serif'],
        },
      },
    },
  },
};

export const typoCleanGeometric: AxisPreset = {
  id: 'typo-clean-geometric',
  axis: 'typography',
  name: 'Luminous Geometric Sans',
  summary: 'Balanced modern grotesque optimized for translucent HUDs and cross-locale clarity.',
  tags: ['minimal', 'glass'],
  affinityTags: ['scifi', 'tactical', 'cozy'],
  conflictTags: [],
  tokens: {
    typography: {
      family: {
        display: {
          $type: 'fontFamily',
          $value: ['Segoe UI Variable Display', 'Pretendard', 'Inter', 'sans-serif'],
        },
        ui: {
          $type: 'fontFamily',
          $value: ['Pretendard', 'Inter', 'Segoe UI', 'sans-serif'],
        },
      },
    },
  },
};

export const typoEditorialCraft: AxisPreset = {
  id: 'typo-editorial-craft',
  axis: 'typography',
  name: 'Journal Humanist & Slab',
  summary: 'Warmstorybook display headers with approachable humanist body copy.',
  tags: ['crafted', 'cozy'],
  affinityTags: ['light', 'fantasy'],
  conflictTags: ['scifi'],
  tokens: {
    typography: {
      family: {
        display: {
          $type: 'fontFamily',
          $value: ['Trebuchet MS', 'Georgia', 'Pretendard', 'serif'],
        },
        ui: {
          $type: 'fontFamily',
          $value: ['Pretendard', 'Segoe UI', 'sans-serif'],
        },
      },
    },
  },
};

export const typoClassicSerif: AxisPreset = {
  id: 'typo-classic-serif',
  axis: 'typography',
  name: 'Chronicle Engraved Serif',
  summary: 'Chiseled literary display titles paired with legible long-form narrative body text.',
  tags: ['fantasy', 'gothic', 'eastern'],
  affinityTags: ['crafted', 'dark'],
  conflictTags: ['arcade', 'scifi'],
  tokens: {
    typography: {
      family: {
        display: {
          $type: 'fontFamily',
          $value: ['Palatino Linotype', 'Book Antiqua', 'Georgia', 'Batang', 'serif'],
        },
        ui: {
          $type: 'fontFamily',
          $value: ['Pretendard', 'Segoe UI', 'sans-serif'],
        },
      },
    },
  },
};

export const typoArcadeDisplay: AxisPreset = {
  id: 'typo-arcade-display',
  axis: 'typography',
  name: 'Heavy Arcade Impact',
  summary: 'Chunky ultra-bold headers built for combo callouts, card titles, and jackpot counters.',
  tags: ['arcade', 'pop'],
  affinityTags: ['high-contrast'],
  conflictTags: ['minimal', 'gothic'],
  tokens: {
    typography: {
      family: {
        display: {
          $type: 'fontFamily',
          $value: ['Impact', 'Arial Black', 'Pretendard', 'sans-serif'],
        },
        ui: {
          $type: 'fontFamily',
          $value: ['Pretendard', 'Segoe UI', 'sans-serif'],
        },
      },
      weight: {
        bold: { $type: 'fontWeight', $value: 800 },
        black: { $type: 'fontWeight', $value: 900 },
      },
    },
  },
};

export const typoPixelMono: AxisPreset = {
  id: 'typo-pixel-mono',
  axis: 'typography',
  name: 'Crisp Arcade Grid Mono',
  summary: 'Fixed-grid monospace display numerals paired with crisp UI sans for pixel-art and retro-modern hybrids.',
  tags: ['pixel', 'arcade', 'tactical'],
  affinityTags: ['high-contrast', 'dark'],
  conflictTags: ['gothic'],
  suggestedCompanions: {
    frame: 'frame-pixel-stepped',
    motion: 'motion-stepped-retro',
  },
  tokens: {
    typography: {
      family: {
        display: {
          $type: 'fontFamily',
          $value: ['Cascadia Mono', 'Consolas', 'Courier New', 'Pretendard', 'monospace'],
        },
        ui: {
          $type: 'fontFamily',
          $value: ['Consolas', 'Pretendard', 'Segoe UI', 'monospace'],
        },
      },
    },
  },
};
