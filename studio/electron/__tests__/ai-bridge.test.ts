import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import {
  createDefaultComposition,
  materializeDraftSelectionToProject,
  synthesizeConceptDrafts,
} from '@gdt/core';
import type { UiStyleContract } from '@gdt/schema';

const require = createRequire(import.meta.url);
const aiBridge = require('../ai-bridge.cjs') as {
  DRAFT_SLOTS: Array<{
    letter: 'A' | 'B' | 'C' | 'D';
    idSuffix: string;
    role: string;
    criticMode: 'canonical' | 'preserve-variation';
    angle: string;
    keepRule: string;
    divergeRules: string[];
    layoutBlueprint: string;
  }>;
  buildStyleContractPrompt: (
    payload: Record<string, unknown>,
    workspaceDir: string,
    cliId: string,
    resolvedImageRefs?: Array<Record<string, unknown>>
  ) => string;
  buildSingleDraftPrompt: (
    payload: Record<string, unknown>,
    workspaceDir: string,
    slot: unknown,
    opts?: Record<string, unknown>
  ) => string;
  buildVisualCriticPrompt: (opts: Record<string, unknown>) => string;
  normalizeStyleContract: (raw: unknown) => UiStyleContract | null;
  parseDelimitedDraftResponse: (rawText: string) => Record<string, unknown> | null;
  parseCriticPatchResponse: (rawText: string) => { previewCss: string; previewHtml?: string } | null;
};

describe('Stage 01 UI visual grammar pipeline helpers (ai-bridge.cjs)', () => {
  it('normalizes UiStyleContract, clamps uiRegions, and preserves sanitized variationBriefs', () => {
    const normalized = aiBridge.normalizeStyleContract({
      sourceSummary: '  글로시 다중 베벨 캐주얼 UI 크롬  ',
      designThesis: '외곽 2px 다크 네이비 키라인 + 상단 50% 광택 끊김 + 3px 하단 베벨 립',
      uiPalette: {
        outerKeyline: '#1a2f52',
        frameFill: '#f4f8ff',
        activeAccent: '#ff9b1a',
        ignoredExtraKey: '#000000',
      },
      frameStack: {
        borderLayers: '2px #1a2f52 외곽선 + 2px #ffffff 상단 림 + 내부 인셋 웰',
        cornerGeometry: '14px 라운드 코너',
      },
      materialAndLight: {
        materiality: '글로시 아크릴 플라스틱',
        glossOrGradient: '상단 0~48% 화이트 틴트, 50% 샤프 글로스 브레이크',
      },
      componentRecipes: {
        primaryButton: '2px 외곽선 + 3px 하단 베벨 립 + 텍스트 1px 외곽선',
        gauges: '인셋 홈 트랙 + 상단 하이라이트 필',
      },
      forbiddenAntiPatterns: ['단일 1px 회색 SaaS 테두리', '', '  플랫 무광 버튼  '],
      observedVsInferred: {
        observed: ['외곽 키라인과 3px 하단 립 확인'],
        inferred: ['웹폰트 Jua/Black Han Sans 근사'],
      },
      uiRegions: [
        { refIndex: 0, label: '헤더+패널', x: -0.1, y: 0.2, w: 0.5, h: 0.6 },
        { refIndex: 0, label: '너무 작음', x: 0.1, y: 0.1, w: 0.01, h: 0.02 },
        { refIndex: 1, label: '하단 바', x: 0.2, y: 0.75, w: 0.9, h: 0.4 },
        { refIndex: 0, label: '슬롯 클러스터', x: 0.3, y: 0.3, w: 0.3, h: 0.3 },
        { refIndex: 0, label: '초과 4번째', x: 0.1, y: 0.1, w: 0.4, h: 0.4 },
      ],
      variationBriefs: {
        A: {
          label: '정통 글로시 베벨',
          paletteShift: '원본 #f4f8ff 라이트 프레임 유지',
          extraIgnored: 'should-drop',
        },
        b: {
          label: '경량 컴팩트 정제',
          geometryAndOrnament: '1.5px 슬림 키라인, 8px 코너, 장식 제거',
        },
        D: {
          label: '다크 옵시디언 반전',
          paletteShift: '다크 #141c2c 프레임 반전 + 네온 앰버 강조',
          layoutAndDensity: '좌측 세로 탭 레일 스플릿',
        },
        Z: { label: 'invalid slot' },
      },
    });

    expect(normalized).not.toBeNull();
    expect(normalized?.sourceSummary).toBe('글로시 다중 베벨 캐주얼 UI 크롬');
    expect(normalized?.uiPalette?.outerKeyline).toBe('#1a2f52');
    expect((normalized?.uiPalette as Record<string, string>)?.ignoredExtraKey).toBeUndefined();
    expect(normalized?.forbiddenAntiPatterns).toEqual(['단일 1px 회색 SaaS 테두리', '플랫 무광 버튼']);
    expect(normalized?.uiRegions).toHaveLength(3);
    expect(normalized?.uiRegions?.[0]).toEqual({
      refIndex: 0,
      label: '헤더+패널',
      x: 0,
      y: 0.2,
      w: 0.5,
      h: 0.6,
    });
    expect(normalized?.uiRegions?.[1]).toEqual({
      refIndex: 1,
      label: '하단 바',
      x: 0.2,
      y: 0.75,
      w: 0.8,
      h: 0.25,
    });
    expect(normalized?.variationBriefs?.A?.label).toBe('정통 글로시 베벨');
    expect((normalized?.variationBriefs?.A as Record<string, string>)?.extraIgnored).toBeUndefined();
    expect(normalized?.variationBriefs?.B?.label).toBe('경량 컴팩트 정제');
    expect(normalized?.variationBriefs?.D?.paletteShift).toContain('#141c2c');
    expect((normalized?.variationBriefs as Record<string, unknown>)?.Z).toBeUndefined();

    expect(aiBridge.normalizeStyleContract({})).toBeNull();
    expect(aiBridge.normalizeStyleContract(null)).toBeNull();
  });

  it('builds differentiated Step 1/2/3 prompts that protect B/C/D variations from critic re-convergence', () => {
    const contract = aiBridge.normalizeStyleContract({
      sourceSummary: '글로시 다중 베벨 캐주얼 UI',
      designThesis: '2px 다크 키라인 + 상단 광택 브레이크 + 3px 하단 립',
      uiPalette: { outerKeyline: '#1a2f52', frameFill: '#f4f8ff', activeAccent: '#ff9b1a' },
      frameStack: { borderLayers: '2px #1a2f52 + 2px #ffffff 림', cornerGeometry: '14px 라운드' },
      materialAndLight: { materiality: '글로시 플라스틱' },
      componentRecipes: { primaryButton: '3px 하단 베벨 립' },
      forbiddenAntiPatterns: ['단일 1px 회색 SaaS 보더'],
      variationBriefs: {
        A: { label: '정통 기준안', paletteShift: '라이트 #f4f8ff 원형' },
        B: { label: '경량 컴팩트 HUD', paletteShift: '고대비 #eef2f7 슬림', layoutAndDensity: '인라인 슬림 헤더 + 가로 4슬롯' },
        C: { label: '장식 입체 쇼케이스', geometryAndOrnament: '삼중 림 + SVG 코너 장식' },
        D: { label: '다크 반전 스플릿', paletteShift: '다크 #121a2a 반전', layoutAndDensity: '좌측 세로 탭 레일' },
      },
    });
    expect(contract).not.toBeNull();

    const step1 = aiBridge.buildStyleContractPrompt({ prompt: '캐주얼 2D RPG UI', round: 1 }, '.', 'codex', []);
    expect(step1).toContain('"variationBriefs"');
    expect(step1).toContain('4-WAY VARIATION MATRIX');

    const slotA = aiBridge.DRAFT_SLOTS[0]!;
    const slotB = aiBridge.DRAFT_SLOTS[1]!;
    const slotD = aiBridge.DRAFT_SLOTS[3]!;

    const draftPromptA = aiBridge.buildSingleDraftPrompt(
      { prompt: '캐주얼 2D RPG UI', round: 1 },
      '.',
      slotA,
      { cliId: 'codex', styleContract: contract, visualRefs: [] }
    );
    const draftPromptD = aiBridge.buildSingleDraftPrompt(
      { prompt: '캐주얼 2D RPG UI', round: 1 },
      '.',
      slotD,
      { cliId: 'codex', styleContract: contract, visualRefs: [] }
    );

    expect(draftPromptA).toContain('CANONICAL UI STYLE CONTRACT (OPTION A');
    expect(draftPromptD).toContain('SHARED UI STYLE DNA');
    expect(draftPromptD).toContain('VARIATION CONTRACT TAKES PRECEDENCE');
    expect(draftPromptD).toContain('다크 #121a2a 반전');
    expect(draftPromptD).toContain('CONTRAST MATRIX — OTHER 3 OPTIONS');
    expect(draftPromptD).toContain('Option B (경량 컴팩트 HUD)');
    expect(draftPromptD).not.toContain('"variationBriefs"');

    const criticPromptA = aiBridge.buildVisualCriticPrompt({
      cliId: 'codex',
      slot: slotA,
      styleContract: contract,
      visualRefs: [{ path: '/tmp/ref.png', label: 'UI Ref' }],
      renderedPngPath: '/tmp/draft-a.png',
      currentHtml: '<div>a</div>',
      currentCss: '.a { color: #000; }',
    });
    const criticPromptB = aiBridge.buildVisualCriticPrompt({
      cliId: 'codex',
      slot: slotB,
      styleContract: contract,
      visualRefs: [{ path: '/tmp/ref.png', label: 'UI Ref' }],
      renderedPngPath: '/tmp/draft-b.png',
      currentHtml: '<div>b</div>',
      currentCss: '.b { color: #000; }',
    });

    expect(criticPromptA).toContain('OPTION A CANONICAL FIDELITY');
    expect(criticPromptA).toContain('REFERENCE UI CHROME — MATCH CLOSELY');
    expect(criticPromptB).toContain('ANTI-CONVERGENCE GUARDRAIL');
    expect(criticPromptB).toContain('NEVER REVERT TO OPTION A / ORIGINAL REFERENCE');
    expect(criticPromptB).toContain("DO NOT REVERT OPTION B'S VARIATION BACK TO THIS");
    expect(criticPromptB).toContain('고대비 #eef2f7 슬림');
  });

  it('parses raw delimited <<<META>>>/<<<HTML>>>/<<<CSS>>>/<<<END>>> drafts and legacy JSON fallback', () => {
    const rawDelimited = `<<<META>>>
\`\`\`json
{
  "id": "r1-a",
  "title": "A. 글로시 라운드 베벨",
  "branchTag": "글로시 베벨",
  "rationale": "다중 키라인과 광택 끊김을 구현한 시안입니다.",
  "borrowedTraits": ["이중 키라인", "50% 글로스 브레이크"]
}
\`\`\`
<<<HTML>>>
<div class="board"><header class="hdr">타이틀 헤더</header><button class="btn-primary">확인</button></div>
<<<CSS>>>
.board { width: 640px; height: 400px; background: transparent; }
.btn-primary { border: 2px solid #1a2f52; box-shadow: inset 0 2px 0 rgba(255,255,255,0.7), 0 3px 0 #184b8c; }
<<<END>>>`;

    const parsed = aiBridge.parseDelimitedDraftResponse(rawDelimited);
    expect(parsed).not.toBeNull();
    expect(parsed?.title).toBe('A. 글로시 라운드 베벨');
    expect(String(parsed?.previewHtml)).toContain('class="btn-primary"');
    expect(String(parsed?.previewCss)).toContain('box-shadow: inset 0 2px 0');

    const legacyJson = JSON.stringify({
      title: 'B. 레거시 JSON',
      previewHtml: '<div class="legacy">ok</div>',
      previewCss: '.legacy { color: #fff; }',
    });
    const parsedLegacy = aiBridge.parseDelimitedDraftResponse(legacyJson);
    expect(parsedLegacy?.title).toBe('B. 레거시 JSON');
    expect(parsedLegacy?.previewHtml).toBe('<div class="legacy">ok</div>');
  });

  it('parses Render-and-Compare critic CSS/HTML patches safely and rejects truncated CSS', () => {
    const validCss = `.board { width: 640px; height: 400px; background: transparent; padding: 14px; }
.panel { border: 2px solid #1b3154; border-radius: 14px; box-shadow: inset 0 2px 0 rgba(255,255,255,0.85), 0 4px 0 #162945; background: linear-gradient(180deg, #f9fcff 0%, #dbe9fb 100%); }`;

    // CSS-only with comment-only HTML placeholder -> should NOT overwrite HTML
    const cssOnlyRaw = `<<<CSS>>>
${validCss}
<<<HTML>>>
<!-- OPTIONAL: emit complete updated HTML ONLY if needed -->
<<<END>>>`;
    const patch1 = aiBridge.parseCriticPatchResponse(cssOnlyRaw);
    expect(patch1).not.toBeNull();
    expect(patch1?.previewCss).toContain('box-shadow: inset 0 2px 0');
    expect(patch1?.previewHtml).toBeUndefined();

    // CSS + substantive HTML update -> both returned
    const cssAndHtmlRaw = `<<<CSS>>>
${validCss}
<<<HTML>>>
<div class="board"><section class="panel"><header class="hdr"><span>타이틀 헤더</span><button class="close">✕</button></header></section></div>
<<<END>>>`;
    const patch2 = aiBridge.parseCriticPatchResponse(cssAndHtmlRaw);
    expect(patch2?.previewCss).toContain('.panel');
    expect(patch2?.previewHtml).toContain('타이틀 헤더');

    // Truncated CSS (<120 chars) -> rejected
    const tooShort = `<<<CSS>>>
.board { color: red; }
<<<END>>>`;
    expect(aiBridge.parseCriticPatchResponse(tooShort)).toBeNull();
  });

  it('persists UiStyleContract onto project.conceptStyleReference during materializeDraftSelectionToProject', () => {
    const baseSpec = createDefaultComposition('graphite', 'action-rpg', 'StyleContractTest');
    const drafts = synthesizeConceptDrafts({ prompt: '글로시 캐주얼 베벨 UI', references: [], round: 1 });
    const firstId = drafts[0]!.id;
    const contract: UiStyleContract = {
      sourceSummary: '글로시 베벨 캐주얼 UI',
      designThesis: '이중 키라인 + 하단 베벨 립',
      uiPalette: { outerKeyline: '#1a2f52', frameFill: '#f4f8ff' },
      frameStack: { borderLayers: '2px 외곽선 + 2px 내부 림' },
      materialAndLight: { materiality: '글로시 플라스틱' },
      componentRecipes: { primaryButton: '3px 하단 베벨 립' },
      forbiddenAntiPatterns: ['단일 1px 회색 SaaS 보더'],
    };

    const next = materializeDraftSelectionToProject(
      baseSpec,
      drafts,
      { color: firstId, typography: firstId, shape: firstId, surface: firstId, spacing: firstId },
      '글로시 캐주얼 베벨 UI',
      contract
    );

    expect(next.conceptStyleReference?.styleContract).toEqual(contract);
  });
});
