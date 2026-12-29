import type { AxisPreset } from '@gdt/schema';
import { SYNTH_PATCHES } from './synth-patches.js';

export const audioTacticalDigital: AxisPreset = {
  id: 'audio-tactical-digital',
  axis: 'audio',
  name: 'Telemetry Digital Click',
  summary: 'Crisp military-scifi telemetry ticks and clean radar confirmations.',
  tags: ['tactical', 'scifi'],
  affinityTags: ['minimal', 'dark'],
  conflictTags: ['cozy', 'gothic'],
  tokens: {},
  synthPatch: SYNTH_PATCHES['synth-tactical-digital'],
};

export const audioCrystalHarmonic: AxisPreset = {
  id: 'audio-crystal-harmonic',
  axis: 'audio',
  name: 'Crystal Glass Chime',
  summary: 'Luminous harmonic overtones suited for sleek menus, magic, and constellation trees.',
  tags: ['glass', 'minimal'],
  affinityTags: ['fantasy', 'eastern', 'scifi'],
  conflictTags: [],
  tokens: {},
  synthPatch: SYNTH_PATCHES['synth-crystal-harmonic'],
};

export const audioPaperStamp: AxisPreset = {
  id: 'audio-paper-stamp',
  axis: 'audio',
  name: 'Craft Paper & Wood Stamp',
  summary: 'Organic card-stock brush and warm wooden stamp thumps with zero ear fatigue.',
  tags: ['crafted', 'cozy'],
  affinityTags: ['light', 'fantasy'],
  conflictTags: ['scifi'],
  tokens: {},
  synthPatch: SYNTH_PATCHES['synth-paper-stamp'],
};

export const audioIronClang: AxisPreset = {
  id: 'audio-iron-clang',
  axis: 'audio',
  name: 'Forged Anvil & Relic Bell',
  summary: 'Metallic 2-operator FM clang with dark resonant chamber tail.',
  tags: ['fantasy', 'gothic'],
  affinityTags: ['dark', 'crafted'],
  conflictTags: ['pop', 'cozy'],
  tokens: {},
  synthPatch: SYNTH_PATCHES['synth-iron-clang'],
};

export const audioArcadeChip: AxisPreset = {
  id: 'audio-arcade-chip',
  axis: 'audio',
  name: 'Hyper Arcade Coin & Snap',
  summary: 'Snappy pitch-swept arcade transients engineered for dopamine-rich combos and loot.',
  tags: ['arcade', 'pop'],
  affinityTags: ['pixel'],
  conflictTags: ['gothic'],
  tokens: {},
  synthPatch: SYNTH_PATCHES['synth-arcade-chip'],
};

export const audioJadeBell: AxisPreset = {
  id: 'audio-jade-bell',
  axis: 'audio',
  name: 'Celestial Jade Resonance',
  summary: 'Serene jade chime attack with silk-string warmth.',
  tags: ['eastern', 'fantasy'],
  affinityTags: ['crafted', 'glass'],
  conflictTags: ['scifi'],
  tokens: {},
  synthPatch: SYNTH_PATCHES['synth-jade-bell'],
};

export const audioChiptunePulse: AxisPreset = {
  id: 'audio-chiptune-pulse',
  axis: 'audio',
  name: '8-Bit Phosphor Pulse',
  summary: 'Crisp 1ms-attack square-wave arpeggio blips and retro arcade coin sweeps.',
  tags: ['pixel', 'arcade'],
  affinityTags: ['pop', 'tactical'],
  conflictTags: ['gothic', 'glass'],
  suggestedCompanions: {
    palette: 'palette-retro-phosphor',
    frame: 'frame-pixel-stepped',
    motion: 'motion-stepped-retro',
  },
  tokens: {},
  synthPatch: SYNTH_PATCHES['synth-chiptune-pulse'],
};
