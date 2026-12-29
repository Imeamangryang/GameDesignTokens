import type { AxisPreset } from '@gdt/schema';
import {
  paletteGraphite,
  paletteFrost,
  paletteTicket,
  paletteIronGothic,
  palettePopArcade,
  paletteCelestialInk,
} from './axes/palettes.js';
import { paletteRetroPhosphor } from './axes/retro-palette.js';
import {
  frameTacticalChamfer,
  frameGlassMinimal,
  frameArcadeSkew,
  frameEasternOctagon,
} from './axes/frames.js';
import { frameCraftedNotch, frameGothicFiligree } from './axes/ornate-frames.js';
import {
  typoTechGrotesk,
  typoCleanGeometric,
  typoEditorialCraft,
  typoClassicSerif,
  typoArcadeDisplay,
  typoPixelMono,
} from './axes/typography.js';
import {
  motionCrispTactical,
  motionSilkyGlass,
  motionTactileCraft,
  motionWeightyGothic,
  motionBouncyArcade,
  motionSteppedRetro,
} from './axes/motion.js';
import {
  audioTacticalDigital,
  audioCrystalHarmonic,
  audioPaperStamp,
  audioIronClang,
  audioArcadeChip,
  audioJadeBell,
  audioChiptunePulse,
} from './axes/audio.js';
import { domainUniversalStatus } from './axes/domains.js';
import { framePixelStepped } from './axes/pixel-frame.js';
import {
  paletteCyberChrome,
  paletteRoyalParchment,
  paletteCandyCasual,
  paletteSurvivalIndustrial,
  paletteMinimalNordic,
} from './axes/expanded-palettes.js';

export { SYNTH_PATCHES } from './axes/synth-patches.js';

export const AXIS_PRESETS: Record<string, AxisPreset> = {
  'palette-graphite': paletteGraphite,
  'palette-frost': paletteFrost,
  'palette-ticket': paletteTicket,
  'palette-iron-gothic': paletteIronGothic,
  'palette-pop-arcade': palettePopArcade,
  'palette-celestial-ink': paletteCelestialInk,
  'frame-tactical-chamfer': frameTacticalChamfer,
  'frame-glass-minimal': frameGlassMinimal,
  'frame-crafted-notch': frameCraftedNotch,
  'frame-gothic-filigree': frameGothicFiligree,
  'frame-arcade-skew': frameArcadeSkew,
  'frame-eastern-octagon': frameEasternOctagon,
  'typo-tech-grotesk': typoTechGrotesk,
  'typo-clean-geometric': typoCleanGeometric,
  'typo-editorial-craft': typoEditorialCraft,
  'typo-classic-serif': typoClassicSerif,
  'typo-arcade-display': typoArcadeDisplay,
  'motion-crisp-tactical': motionCrispTactical,
  'motion-silky-glass': motionSilkyGlass,
  'motion-tactile-craft': motionTactileCraft,
  'motion-weighty-gothic': motionWeightyGothic,
  'motion-bouncy-arcade': motionBouncyArcade,
  'audio-tactical-digital': audioTacticalDigital,
  'audio-crystal-harmonic': audioCrystalHarmonic,
  'audio-paper-stamp': audioPaperStamp,
  'audio-iron-clang': audioIronClang,
  'audio-arcade-chip': audioArcadeChip,
  'audio-jade-bell': audioJadeBell,
  'domain-status': domainUniversalStatus,
  'palette-retro-phosphor': paletteRetroPhosphor,
  'frame-pixel-stepped': framePixelStepped,
  'typo-pixel-mono': typoPixelMono,
  'motion-stepped-retro': motionSteppedRetro,
  'audio-chiptune-pulse': audioChiptunePulse,
  'palette-cyber-chrome': paletteCyberChrome,
  'palette-royal-parchment': paletteRoyalParchment,
  'palette-candy-casual': paletteCandyCasual,
  'palette-survival-industrial': paletteSurvivalIndustrial,
  'palette-minimal-nordic': paletteMinimalNordic,
};
