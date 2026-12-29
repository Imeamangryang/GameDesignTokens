import type { AxisPreset } from '@gdt/schema';

export const motionCrispTactical: AxisPreset = {
  id: 'motion-crisp-tactical',
  axis: 'motion',
  name: 'Zero-Slop Tactical Snap',
  summary: 'Critically damped 120ms springs with zero floaty overshoot for competitive clarity.',
  tags: ['tactical', 'scifi'],
  affinityTags: ['minimal', 'high-contrast'],
  conflictTags: ['cozy'],
  tokens: {
    motion: {
      duration: {
        fast: { $type: 'duration', $value: { value: 110, unit: 'ms' } },
        normal: { $type: 'duration', $value: { value: 185, unit: 'ms' } },
      },
      spring: {
        ui: { $type: 'motion.spring', $value: { responseMs: 135, dampingRatio: 0.92, mass: 1 } },
        bouncy: { $type: 'motion.spring', $value: { responseMs: 170, dampingRatio: 0.76, mass: 1 } },
      },
    },
  },
};

export const motionSilkyGlass: AxisPreset = {
  id: 'motion-silky-glass',
  axis: 'motion',
  name: 'Fluid Laminar Glide',
  summary: 'Smooth, weightless deceleration curves with restrained camera trauma.',
  tags: ['glass', 'minimal'],
  affinityTags: ['eastern', 'scifi'],
  conflictTags: ['arcade'],
  tokens: {
    motion: {
      duration: {
        fast: { $type: 'duration', $value: { value: 150, unit: 'ms' } },
        normal: { $type: 'duration', $value: { value: 260, unit: 'ms' } },
      },
      spring: {
        ui: { $type: 'motion.spring', $value: { responseMs: 210, dampingRatio: 0.88, mass: 1 } },
      },
    },
  },
};

export const motionTactileCraft: AxisPreset = {
  id: 'motion-tactile-craft',
  axis: 'motion',
  name: 'Paper & Stamp Tactile Bounce',
  summary: 'Pleasant physical card lift and gentle stamp settle.',
  tags: ['crafted', 'cozy'],
  affinityTags: ['light', 'pop'],
  conflictTags: [],
  tokens: {
    motion: {
      spring: {
        ui: { $type: 'motion.spring', $value: { responseMs: 185, dampingRatio: 0.7, mass: 1 } },
        bouncy: { $type: 'motion.spring', $value: { responseMs: 225, dampingRatio: 0.58, mass: 1 } },
      },
    },
  },
};

export const motionWeightyGothic: AxisPreset = {
  id: 'motion-weighty-gothic',
  axis: 'motion',
  name: 'Deliberate Relic Weight',
  summary: 'Heavy stone-and-iron inertia with authoritative impact follow-through.',
  tags: ['fantasy', 'gothic', 'eastern'],
  affinityTags: ['dark'],
  conflictTags: ['pop', 'arcade'],
  tokens: {
    motion: {
      duration: {
        fast: { $type: 'duration', $value: { value: 175, unit: 'ms' } },
        normal: { $type: 'duration', $value: { value: 320, unit: 'ms' } },
        deliberate: { $type: 'duration', $value: { value: 520, unit: 'ms' } },
      },
      spring: {
        ui: { $type: 'motion.spring', $value: { responseMs: 270, dampingRatio: 0.9, mass: 1.35 } },
        heavy: { $type: 'motion.spring', $value: { responseMs: 380, dampingRatio: 0.94, mass: 1.6 } },
      },
    },
  },
};

export const motionBouncyArcade: AxisPreset = {
  id: 'motion-bouncy-arcade',
  axis: 'motion',
  name: 'Elastic Arcade Juice',
  summary: 'Energetic spring overshoot, punchy card slams, and expressive trauma shake.',
  tags: ['arcade', 'pop'],
  affinityTags: ['crafted'],
  conflictTags: ['gothic', 'minimal'],
  tokens: {
    motion: {
      duration: {
        fast: { $type: 'duration', $value: { value: 125, unit: 'ms' } },
        normal: { $type: 'duration', $value: { value: 220, unit: 'ms' } },
      },
      spring: {
        ui: { $type: 'motion.spring', $value: { responseMs: 175, dampingRatio: 0.54, mass: 0.9 } },
        bouncy: { $type: 'motion.spring', $value: { responseMs: 215, dampingRatio: 0.46, mass: 0.9 } },
      },
    },
  },
};

export const motionSteppedRetro: AxisPreset = {
  id: 'motion-stepped-retro',
  axis: 'motion',
  name: '2px Quantized Sprite Snap',
  summary: 'Quantizes motion translations to 2px integer grid steps and discrete 8-step sprite scales.',
  tags: ['pixel', 'arcade'],
  affinityTags: ['crafted', 'tactical'],
  conflictTags: ['glass'],
  suggestedCompanions: {
    frame: 'frame-pixel-stepped',
    audio: 'audio-chiptune-pulse',
  },
  tokens: {
    motion: {
      duration: {
        fast: { $type: 'duration', $value: { value: 100, unit: 'ms' } },
        normal: { $type: 'duration', $value: { value: 180, unit: 'ms' } },
      },
      spring: {
        ui: { $type: 'motion.spring', $value: { responseMs: 140, dampingRatio: 0.78, mass: 1 } },
        bouncy: { $type: 'motion.spring', $value: { responseMs: 170, dampingRatio: 0.62, mass: 1 } },
      },
      stepped: {
        default: { $type: 'motion.stepped', $value: { pixelSnap: 2, scaleSteps: 8 } },
      },
    },
  },
};
