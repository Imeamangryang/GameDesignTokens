/**
 * @gdt/core — Taste Finder & Natural-Language Style/Genre Recommender
 * Allows both humans (via A/B Taste Coordinates) and AI Agents (via natural-language prompts)
 * to get harmony-verified ProjectCompositionSpecs without guesswork.
 */

import {
  type GdtRegistry,
  type GenreBlueprint,
  type HarmonyTag,
  type ProjectCompositionSpec,
  type TasteCoordinates,
  type ThemeArchetype,
  type VibeMacros,
} from '@gdt/schema';

export interface StyleRecommendation {
  score: number;
  theme: ThemeArchetype;
  blueprint: GenreBlueprint;
  rationale: string[];
  suggestedSpec: ProjectCompositionSpec;
}

const KEYWORD_SYNONYMS: Array<{ pattern: RegExp; tags: HarmonyTag[]; genreHints: string[] }> = [
  {
    pattern: /전술|사이버|택티컬|군사|단말|메카|슈터|fps|tactical|scifi|cyber|mech|shooter|military/i,
    tags: ['tactical', 'scifi', 'dark', 'high-contrast'],
    genreHints: ['boomer-shooter', 'tactical-srpg', 'action-rpg'],
  },
  {
    pattern: /유리|미니멀|깨끗|투명|서리|현대|frost|glass|minimal|clean|sleek|translucent/i,
    tags: ['glass', 'minimal'],
    genreHints: ['action-rpg', 'deckbuilding-roguelike', 'rhythm-arcade'],
  },
  {
    pattern: /수첩|티켓|종이|아늑|따뜻|수공예|힐링|탐험|농장|cozy|craft|paper|ticket|journal|warm|adventure/i,
    tags: ['crafted', 'cozy', 'light'],
    genreHints: ['cozy-adventure', 'tactical-srpg', 'deckbuilding-roguelike'],
  },
  {
    pattern: /다크\s*판타지|고딕|소울|금속|중세|철|어두운|던전|dark\s*fantasy|gothic|souls|iron|medieval|grim|dungeon/i,
    tags: ['fantasy', 'gothic', 'dark', 'crafted'],
    genreHints: ['action-rpg', 'deckbuilding-roguelike', 'tactical-srpg'],
  },
  {
    pattern: /팝|아케이드|리듬|캐주얼|경쾌|통통|발라트로|카지노|pop|arcade|rhythm|casual|bouncy|vibrant/i,
    tags: ['arcade', 'pop', 'high-contrast'],
    genreHints: ['rhythm-arcade', 'deckbuilding-roguelike'],
  },
  {
    pattern: /동양|수묵|선협|무협|붓|별자리|신비|eastern|ink|celestial|mystic|oriental/i,
    tags: ['eastern', 'fantasy'],
    genreHints: ['action-rpg', 'narrative-world', 'deckbuilding-roguelike'],
  },
  {
    pattern: /카드|덱빌딩|로그라이크|3택|card|deck|roguelike|draft/i,
    tags: [],
    genreHints: ['deckbuilding-roguelike'],
  },
  {
    pattern: /턴제|타일|격자|전략|srpg|grid|turn-based|strategy|tactics/i,
    tags: [],
    genreHints: ['tactical-srpg'],
  },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function coordinatesToVibeMacros(coords: TasteCoordinates, base: VibeMacros): VibeMacros {
  return {
    sharpness: clamp01(base.sharpness + coords.softToSharp * 0.35),
    ornamentDensity: clamp01(base.ornamentDensity + coords.minimalToOrnate * 0.35),
    motionWeight: clamp01(base.motionWeight + coords.lightToWeighty * 0.35),
    juiceIntensity: clamp01((base.juiceIntensity + (coords.minimalToOrnate + 1) * 0.25)),
    audioWarmth: clamp01(base.audioWarmth - coords.softToSharp * 0.3),
  };
}

/** Ranks themes against 4D bipolar Taste Finder coordinates */
export function matchTasteCoordinates(
  registry: GdtRegistry,
  coords: TasteCoordinates,
  blueprintId?: string
): StyleRecommendation[] {
  const blueprints = Object.values(registry.blueprints);
  const chosenBlueprint =
    (blueprintId ? registry.blueprints[blueprintId] : undefined) ?? blueprints[0];

  const results: StyleRecommendation[] = Object.values(registry.themes).map((theme) => {
    const tc = theme.tasteCoordinates;
    const dist = Math.hypot(
      tc.softToSharp - coords.softToSharp,
      tc.minimalToOrnate - coords.minimalToOrnate,
      tc.lightToWeighty - coords.lightToWeighty,
      tc.brightToDark - coords.brightToDark
    );
    const maxDist = 4.0;
    const score = Number(Math.max(0, 100 * (1 - dist / maxDist)).toFixed(1));

    const mergedDomains = [
      ...new Set([...theme.defaultAxes.domains, ...chosenBlueprint.recommendedDomains]),
    ];

    const suggestedSpec: ProjectCompositionSpec = {
      projectName: 'MyGameUI',
      blueprintId: chosenBlueprint.id,
      baseTheme: theme.id,
      axes: {
        ...theme.defaultAxes,
        domains: mergedDomains,
      },
      vibeMacros: coordinatesToVibeMacros(coords, theme.defaultVibeMacros),
      ergonomicsProfile: chosenBlueprint.recommendedErgonomics,
      localeScript: 'latin',
      colorVisionMode: 'normal',
      semanticHueStripTest: false,
      inputGlyphMode: 'gamepad-xbox',
      selectedScreens: [],
      plannedScreens: [],
      tokenOverrides: {},
    };

    return {
      score,
      theme,
      blueprint: chosenBlueprint,
      rationale: [
        `선택하신 감성 좌표와 '${theme.name}' 테마의 조형/명암/무게감 일치도가 ${score}%입니다.`,
        `'${chosenBlueprint.name}' 블루프린트의 도메인 토큰과 에르고노믹스를 결합했습니다.`,
      ],
      suggestedSpec,
    };
  });

  return results.sort((a, b) => b.score - a.score);
}

/** Matches natural-language game descriptions (Korean or English) to verified Preset & Screen specs */
export function recommendFromPrompt(
  registry: GdtRegistry,
  prompt: string
): StyleRecommendation[] {
  const matchedTags = new Set<HarmonyTag>();
  const genreScores = new Map<string, number>();

  for (const rule of KEYWORD_SYNONYMS) {
    if (rule.pattern.test(prompt)) {
      rule.tags.forEach((t) => matchedTags.add(t));
      for (const g of rule.genreHints) {
        genreScores.set(g, (genreScores.get(g) ?? 0) + 2);
      }
    }
  }

  for (const bp of Object.values(registry.blueprints)) {
    for (const kw of bp.keywords) {
      if (prompt.toLowerCase().includes(kw.toLowerCase())) {
        genreScores.set(bp.id, (genreScores.get(bp.id) ?? 0) + 3);
      }
    }
  }

  const sortedBlueprints = Object.values(registry.blueprints).sort(
    (a, b) => (genreScores.get(b.id) ?? 0) - (genreScores.get(a.id) ?? 0)
  );
  const bestBlueprint = sortedBlueprints[0];

  const isHandheld = /스팀덱|휴대|모바일|터치|handheld|deck|mobile|touch/i.test(prompt);
  const isPad = /패드|콘솔|컨트롤러|gamepad|controller|console/i.test(prompt);
  const isCjk = /한글|한국어|일본어|중국어|한자|cjk|korean|japanese/i.test(prompt);

  const results: StyleRecommendation[] = Object.values(registry.themes).map((theme) => {
    let score = 40;
    const rationale: string[] = [];

    const tagHits = theme.tags.filter((t) => matchedTags.has(t));
    score += tagHits.length * 16;
    if (tagHits.length > 0) {
      rationale.push(`프롬프트의 감성 키워드(${tagHits.join(', ')})가 '${theme.name}' 아키타입과 직접 부합합니다.`);
    }

    if (bestBlueprint.recommendedThemes.includes(theme.id)) {
      score += 18;
      rationale.push(`'${bestBlueprint.name}' 장르 블루프린트의 우선 추천 테마입니다.`);
    }

    if (prompt.toLowerCase().includes(theme.id.toLowerCase()) || prompt.includes(theme.name)) {
      score += 30;
    }

    score = Math.min(99, score);
    const mergedDomains = [
      ...new Set([...theme.defaultAxes.domains, ...bestBlueprint.recommendedDomains]),
    ];

    const suggestedSpec: ProjectCompositionSpec = {
      projectName: 'CustomGameUI',
      blueprintId: bestBlueprint.id,
      baseTheme: theme.id,
      axes: {
        ...theme.defaultAxes,
        domains: mergedDomains,
      },
      vibeMacros: { ...theme.defaultVibeMacros },
      ergonomicsProfile: isHandheld
        ? 'handheld-deck'
        : isPad
          ? 'console-10ft'
          : bestBlueprint.recommendedErgonomics,
      localeScript: isCjk ? 'cjk' : 'latin',
      colorVisionMode: 'normal',
      semanticHueStripTest: false,
      inputGlyphMode: isPad ? 'gamepad-xbox' : 'keyboard-mouse',
      selectedScreens: [],
      plannedScreens: [],
      tokenOverrides: {},
    };

    if (rationale.length === 0) {
      rationale.push(`'${theme.name}' (${theme.tagline}) 스타일과 '${bestBlueprint.name}' 도메인 구성을 조합했습니다.`);
    }

    return {
      score,
      theme,
      blueprint: bestBlueprint,
      rationale,
      suggestedSpec,
    };
  });

  return results.sort((a, b) => b.score - a.score);
}
