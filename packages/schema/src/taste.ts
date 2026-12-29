/**
 * @gdt/schema — Taste Discovery, Vibe Macros, 6-Axis Harmony Guardrails, and Genre Blueprints
 */

import type { SoundMaterialId, SynthPatchSpec } from './audio.js';
import type { UiStyleContract } from './drafts.js';
import type { PlannedScreenSpec } from './screens.js';
import type {
  ColorVisionMode,
  FormFactorId,
  GameFrameValue,
  InnerStrokeStyle,
  InputGlyphMode,
  LocaleScriptId,
  TokenTree,
  ShapeSilhouette,
  SurfacePatternKind,
  OrnamentKind,
  OklchColorValue,
} from './tokens.js';
import type { AuthoredDesign } from './authored-design.js';

/**
 * 5 Semantic Aesthetic Macros (0.0 to 1.0, neutral = 0.5).
 * Adjusts 10~20 underlying tokens simultaneously in mathematical harmony
 * so non-designers and AI agents can shape feel without creating Frankenstein clashes.
 */
export interface VibeMacros {
  /** 0.0 = Soft/Pill/Organic <-> 1.0 = Razor-Sharp/Chamfered/Angular */
  sharpness: number;
  /** 0.0 = Clean Minimalist <-> 1.0 = Richly Crafted/Stitched/Filigreed */
  ornamentDensity: number;
  /** 0.0 = Snappy/Instant Crisp <-> 1.0 = Weighty/Deliberate/Heavy Follow-through */
  motionWeight: number;
  /** 0.0 = Restrained/Tactical <-> 1.0 = Explosive Arcade/High-Juice Spectacle */
  juiceIntensity: number;
  /** 0.0 = Cold/Crisp/Digital/Crystal <-> 1.0 = Warm/Acoustic/Wood/Paper */
  audioWarmth: number;
}

export const DEFAULT_VIBE_MACROS: VibeMacros = {
  sharpness: 0.5,
  ornamentDensity: 0.5,
  motionWeight: 0.5,
  juiceIntensity: 0.5,
  audioWarmth: 0.5,
};

export type HarmonyTag =
  | 'tactical'
  | 'scifi'
  | 'minimal'
  | 'glass'
  | 'crafted'
  | 'cozy'
  | 'fantasy'
  | 'gothic'
  | 'arcade'
  | 'pop'
  | 'pixel'
  | 'eastern'
  | 'dark'
  | 'light'
  | 'high-contrast';

export type PresetAxisKind =
  | 'palette'
  | 'frame'
  | 'typography'
  | 'motion'
  | 'audio'
  | 'domain';

export interface AxisPreset {
  id: string;
  axis: PresetAxisKind;
  name: string;
  summary: string;
  /** Aesthetic tags describing this preset's character */
  tags: HarmonyTag[];
  /** Tags that harmonize naturally with this preset */
  affinityTags: HarmonyTag[];
  /** Tags that produce aesthetic dissonance ("Frankenstein warning") unless user intentionally overrides */
  conflictTags: HarmonyTag[];
  /** Suggested companion preset IDs on other axes when this preset is selected */
  suggestedCompanions?: Partial<Record<Exclude<PresetAxisKind, 'domain'>, string>>;
  tokens: TokenTree;
  synthPatch?: SynthPatchSpec;
}

/** 4 Bipolar Taste Discovery coordinates (-1.0 to +1.0) for the Visual A/B Taste Finder */
export interface TasteCoordinates {
  /** -1.0 Soft/Cozy <-> +1.0 Sharp/Tactical */
  softToSharp: number;
  /** -1.0 Minimal/Clean <-> +1.0 Ornate/Crafted */
  minimalToOrnate: number;
  /** -1.0 Snappy/Light <-> +1.0 Weighty/Dramatic */
  lightToWeighty: number;
  /** -1.0 Bright/Daylight <-> +1.0 Dark/Atmospheric */
  brightToDark: number;
}

export interface ThemeArchetype {
  id: string;
  code: string;
  name: string;
  tagline: string;
  description: string;
  tasteCoordinates: TasteCoordinates;
  tags: HarmonyTag[];
  genreFit: string[];
  defaultAxes: {
    palette: string;
    frame: string;
    typography: string;
    motion: string;
    audio: string;
    domains: string[];
  };
  defaultVibeMacros: VibeMacros;
  /** Theme-specific signature overrides layered atop its default axes */
  signatureTokens?: TokenTree;
}

export interface HarmonyWarning {
  severity: 'advisory' | 'clash';
  axisA: PresetAxisKind;
  presetA: string;
  axisB: PresetAxisKind;
  presetB: string;
  reason: string;
  suggestion: string;
}

/** Opinionated Genre Blueprint & AI Agent Design Playbook */
export interface GenreBlueprint {
  id: string;
  name: string;
  summary: string;
  keywords: string[];
  recommendedThemes: string[];
  recommendedDomains: string[];
  recommendedErgonomics: FormFactorId;
  recommendedScreens: string[];
  requiredRecipes: string[];
  /** Explicit visual hierarchy & pacing rules injected into AI Agent context */
  designRules: string[];
  /** Common amateur/AI mistakes explicitly forbidden in this genre */
  antiPatterns: string[];
}

export interface DesignPalette {
  canvas: OklchColorValue;
  panel: OklchColorValue;
  card: OklchColorValue;
  border: OklchColorValue;
  text: OklchColorValue;
  secondaryText: OklchColorValue;
  accent: OklchColorValue;
  secondaryAccent: OklchColorValue;
}

export interface DesignTaste {
  palette?: DesignPalette;
  semanticPalette?: {
    positive?: OklchColorValue;
    warning?: OklchColorValue;
    danger?: OklchColorValue;
  };
  hue: number;
  secondaryHue?: number;
  chroma: number;
  brightness: number;
  contrast: number;
  silhouette: ShapeSilhouette;
  corners: number;
  ornament: OrnamentKind;
  strokeWidth?: number;
  innerStrokeStyle?: InnerStrokeStyle;
  dividerStyle?: GameFrameValue['dividerStyle'];
  bottomLipDepth?: number;
  pattern: SurfacePatternKind;
  texture: number;
  depth: number;
  glassBlurPx?: number;
  sheenIntensity?: number;
  shadowOpacity?: number;
  fontFamily: string[];
  displayFontFamily?: string[];
  monoFontFamily?: string[];
  headingWeight?: number;
  typeScale: number;
  spacing: number;
  motionSpeed: number;
  bounce: number;
  motionSteps: number;
  soundMaterial?: SoundMaterialId;
  waveform: SynthPatchSpec['body']['waveform'];
  pitchHz: number;
  soundTail: number;
}

export interface ProjectCompositionSpec {
  projectName: string;
  blueprintId?: string;
  /** Legacy project input. New compositions store editable taste values. */
  baseTheme?: string;
  axes?: {
    palette: string;
    frame: string;
    typography: string;
    motion: string;
    audio: string;
    domains: string[];
  };
  taste?: DesignTaste;
  tasteSelections?: Record<string, string[]>;
  vibeMacros: VibeMacros;
  ergonomicsProfile: FormFactorId;
  localeScript: LocaleScriptId;
  colorVisionMode: ColorVisionMode;
  /** Strips semantic hues to verify icon+shape+pattern dual encoding */
  semanticHueStripTest: boolean;
  inputGlyphMode: InputGlyphMode;
  selectedScreens: string[];
  /** Project-owned screen list (checked from catalog or custom-added; pending until authored in gdt-workspace/screens/) */
  plannedScreens?: PlannedScreenSpec[];
  /** Confirmed Stage 01 free-form visual specimen retained as master art-direction reference for Stages 02-04 */
  conceptStyleReference?: {
    draftId: string;
    title: string;
    branchTag?: string;
    rationale?: string;
    prompt?: string;
    previewHtml: string;
    previewCss: string;
    fontImports?: string[];
    styleContract?: UiStyleContract;
  };
  /** Tokens and parts made from the confirmed draft. The layer between `taste` and `tokenOverrides` */
  authoredDesign?: AuthoredDesign;
  /** Delta-only overrides so upstream registry updates never conflict */
  tokenOverrides: Record<string, unknown>;
}
