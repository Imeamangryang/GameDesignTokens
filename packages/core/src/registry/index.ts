/**
 * @gdt/core — Isomorphic Embedded Registry & Default Composition Factory
 */

import type { GdtRegistry, ProjectCompositionSpec } from '@gdt/schema';
import { AXIS_PRESETS, SYNTH_PATCHES } from './axes.js';
import {
  AUDIO_RULES,
  CORE_TOKENS,
  ERGONOMICS_PROFILES,
  SCRIPT_PROFILES,
  SOUND_EVENTS,
} from './foundations.js';
import { SITUATION_RECIPES } from './recipes.js';
import { COMPOUND_COMPONENTS, SCREEN_SPECS } from './screens.js';
import { GENRE_BLUEPRINTS, THEME_ARCHETYPES } from './themes-blueprints.js';

export const DEFAULT_REGISTRY: GdtRegistry = {
  version: '2.0.0',
  coreTokens: CORE_TOKENS,
  ergonomicsProfiles: ERGONOMICS_PROFILES,
  scriptProfiles: SCRIPT_PROFILES,
  audioRules: AUDIO_RULES,
  soundEvents: SOUND_EVENTS,
  synthPatches: SYNTH_PATCHES,
  axes: AXIS_PRESETS,
  themes: THEME_ARCHETYPES,
  blueprints: GENRE_BLUEPRINTS,
  recipes: SITUATION_RECIPES,
  compounds: COMPOUND_COMPONENTS,
  screens: SCREEN_SPECS,
};

export function cloneDefaultRegistry(): GdtRegistry {
  return structuredClone(DEFAULT_REGISTRY);
}

export function createDefaultComposition(
  themeId = 'graphite',
  blueprintId = 'action-rpg',
  projectName = 'AetherVanguardUI'
): ProjectCompositionSpec & Required<Pick<ProjectCompositionSpec, 'baseTheme' | 'axes'>> {
  const theme = DEFAULT_REGISTRY.themes[themeId] ?? Object.values(DEFAULT_REGISTRY.themes)[0];
  const blueprint =
    DEFAULT_REGISTRY.blueprints[blueprintId] ?? Object.values(DEFAULT_REGISTRY.blueprints)[0];

  const domains = [...new Set([...theme.defaultAxes.domains, ...blueprint.recommendedDomains])];
  return {
    projectName,
    blueprintId: blueprint.id,
    baseTheme: theme.id,
    axes: {
      ...theme.defaultAxes,
      domains,
    },
    vibeMacros: { ...theme.defaultVibeMacros },
    ergonomicsProfile: blueprint.recommendedErgonomics,
    localeScript: 'latin',
    colorVisionMode: 'normal',
    semanticHueStripTest: false,
    inputGlyphMode: 'gamepad-xbox',
    selectedScreens: [],
    plannedScreens: [],
    tokenOverrides: {},
  };
}

export {
  AUDIO_RULES,
  AXIS_PRESETS,
  COMPOUND_COMPONENTS,
  CORE_TOKENS,
  ERGONOMICS_PROFILES,
  GENRE_BLUEPRINTS,
  SCRIPT_PROFILES,
  SCREEN_SPECS,
  SITUATION_RECIPES,
  SOUND_EVENTS,
  SYNTH_PATCHES,
  THEME_ARCHETYPES,
};
