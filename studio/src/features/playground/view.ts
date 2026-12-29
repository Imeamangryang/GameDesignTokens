import type { ResolvedDesignSystem } from '@gdt/core';
import type {
  GameElevationValue,
  GameFrameValue,
  GameInteractionStateValue,
  GameScrimValue,
  GameShapeValue,
  MotionAccessibilityValue,
  MotionFeedbackValue,
  MotionInputProfileValue,
  MotionLoopValue,
  MotionPhaseValue,
} from '@gdt/schema';
import { icon } from '../../icons.js';
import { escapeHtml } from '../../shared/html.js';
import {
  elevationShadowCss,
  formatTokenValueSummary,
  getColorHex,
  getColorRgba,
  getDimPx,
  getFontStack,
  shapeInlineCss,
} from '../../shared/token-style.js';
import { renderSlideOverTokenDrawer } from '../tokens/drawer-view.js';
import { resolvePanelStyle } from './panel-style.js';
import type { PlaygroundState } from './state.js';

export interface LabGroupMeta {
  id: string;
  num: string;
  name: string;
  shortName: string;
  tokens: readonly string[];
}

export const LAB_GROUPS: readonly LabGroupMeta[] = [
  {
    id: 'buttons',
    num: '01',
    name: '버튼 · 6상태 · 조작 안전장치',
    shortName: '버튼·안전',
    tokens: [
      'color.accent.primary',
      'color.text.onAccent',
      'color.surface.panel',
      'color.border.default',
      'color.border.focus',
      'shape.button',
      'frame.button',
      'interaction.hover',
      'interaction.pressed',
      'interaction.focused',
      'interaction.selected',
      'interaction.disabled',
      'motion.feedback.holdConfirm',
      'motion.feedback.repeatDamping',
      'motion.spring.productive',
    ],
  },
  {
    id: 'panels',
    num: '02',
    name: '패널 · 카드 · In/Loop/Out',
    shortName: '패널·모션',
    tokens: [
      'color.surface.panel',
      'color.surface.card',
      'surface.panel',
      'surface.card',
      'shape.panel',
      'frame.panel',
      'elevation.2',
      'motion.in.panel',
      'motion.out.panel',
      'motion.loop.ambient',
      'motion.spring.spatialDefault',
      'motion.spring.effectsDefault',
    ],
  },
  {
    id: 'gauges',
    num: '03',
    name: '게이지 · 수치 롤링 · 로딩 교차',
    shortName: '게이지·로딩',
    tokens: [
      'color.surface.inset',
      'color.accent.positive',
      'color.accent.primary',
      'color.accent.warning',
      'color.accent.danger',
      'shape.badge',
      'motion.feedback.valueDelta',
      'motion.feedback.loadingCrossfade',
      'typography.family.mono',
    ],
  },
  {
    id: 'slots',
    num: '04',
    name: '그리드 슬롯 · 스태거 예산 · 이동 포커스',
    shortName: '슬롯·포커스',
    tokens: [
      'color.surface.inset',
      'color.border.default',
      'color.accent.primary',
      'shape.card',
      'sizing.slot.md',
      'motion.in.item',
      'motion.out.item',
      'motion.loop.focus',
      'motion.input.gamepad',
      'interaction.selected',
    ],
  },
  {
    id: 'inputs',
    num: '05',
    name: '옵션 · 드롭다운 · 경계 탄성',
    shortName: '옵션·경계',
    tokens: [
      'color.surface.inset',
      'color.border.default',
      'color.border.focus',
      'color.accent.primary',
      'shape.input',
      'sizing.control.md',
      'layer.floating',
      'elevation.3',
      'motion.feedback.boundaryResistance',
    ],
  },
  {
    id: 'navigation',
    num: '06',
    name: '화면 전환 토폴로지 · 인터럽트',
    shortName: '전환·탭',
    tokens: [
      'color.surface.panel',
      'color.surface.inset',
      'color.accent.primary',
      'color.text.primary',
      'color.text.secondary',
      'shape.button',
      'interaction.focused',
      'motion.transition.lateralPeer',
      'motion.transition.hierarchicalPush',
      'motion.transition.sharedContainer',
      'typography.family.mono',
    ],
  },
  {
    id: 'overlays',
    num: '07',
    name: '모달 · 스크림 · 툴팁',
    shortName: '모달·스크림',
    tokens: [
      'color.surface.elevated',
      'surface.elevated',
      'layer.modal',
      'elevation.4',
      'scrim.medium',
      'motion.in.modal',
      'motion.out.modal',
      'motion.transition.overlayModal',
      'shape.panel',
      'frame.panel',
    ],
  },
  {
    id: 'feedback',
    num: '08',
    name: '배지 · 알림 · 주의 루프',
    shortName: '알림·루프',
    tokens: [
      'color.accent.positive',
      'color.accent.warning',
      'color.accent.danger',
      'color.accent.primary',
      'color.surface.card',
      'shape.badge',
      'layer.toast',
      'motion.loop.attention',
    ],
  },
];

export function renderLabPopoverContent(ds: ResolvedDesignSystem, id: string): string {
  const group = LAB_GROUPS.find((g) => g.id === id);
  if (!group) return '';
  const paths = group.tokens.filter((p) => ds.tokens[p]);

  return `
    <div class="lab-pop-head">
      <div>
        <span class="lab-pop-num">${group.num}</span>
        <strong>${escapeHtml(group.name)} · 적용 토큰</strong>
      </div>
      <button type="button" class="lab-pop-close" data-lab-close-inspector="1" aria-label="토큰 패널 닫기">×</button>
    </div>
    <div class="lab-pop-body">
      <div class="lab-insp-list">
        ${paths
          .map((p) => {
            const info = formatTokenValueSummary(ds, p);
            return `
              <button type="button" class="lab-insp-edit" data-edit-token="${escapeHtml(p)}">
                <span class="insp-top">${info.previewHtml}<code>${escapeHtml(p)}</code></span>
                <span class="insp-bottom">
                  ${info.aliasLabel ? `<span class="insp-alias">→ ${escapeHtml(info.aliasLabel)}</span>` : '<span></span>'}
                  <strong>${escapeHtml(info.valueLabel)}</strong>
                </span>
              </button>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

function buildStateInlineStyle(
  st: GameInteractionStateValue | undefined,
  focusHex: string,
  accentHex: string
): string {
  if (!st) return '';
  const bright = Math.max(0.55, Math.min(1.4, 1 + st.lightnessDelta * 2.2));
  const parts = [
    `transform:translateY(${st.offsetYPx}px) scale(${st.scale})`,
    `filter:brightness(${bright.toFixed(2)}) saturate(${st.saturationScale.toFixed(2)})`,
    `opacity:${st.opacity}`,
  ];
  if (st.ringWidthPx > 0) {
    parts.push(`outline:${st.ringWidthPx}px solid ${focusHex}`);
    parts.push(`outline-offset:${st.ringOffsetPx}px`);
  }
  if (st.glowIntensity > 0.02) {
    const glowPx = Math.round(st.glowIntensity * 18);
    parts.push(`box-shadow:0 0 ${glowPx}px color-mix(in srgb, ${accentHex} ${Math.round(st.glowIntensity * 70)}%, transparent)`);
  }
  if (st.borderBoost >= 0.75) {
    parts.push(`border-color:${focusHex}`);
  }
  return parts.join(';');
}

export function renderInteractivePlaygroundHtml(
  ds: ResolvedDesignSystem,
  pg: PlaygroundState,
  editingPath: string | null
): string {
  const panelStyle = resolvePanelStyle(ds, 'panel', 'panel', 'panel');
  const cardStyle = resolvePanelStyle(ds, 'card', 'card', 'card');
  const elevatedStyle = resolvePanelStyle(
    ds,
    'panel',
    'panel',
    'panel',
    getColorRgba(ds, 'color.border.default', '#64748b')
  );
  const tooltipStyle = resolvePanelStyle(ds, 'card', 'card', 'tooltip');

  const btnShape = shapeInlineCss(ds.tokens['shape.button']?.resolvedValue as GameShapeValue | undefined);
  const inputShape = shapeInlineCss(ds.tokens['shape.input']?.resolvedValue as GameShapeValue | undefined);
  const cardShape = shapeInlineCss(ds.tokens['shape.card']?.resolvedValue as GameShapeValue | undefined);
  const badgeShape = shapeInlineCss(ds.tokens['shape.badge']?.resolvedValue as GameShapeValue | undefined);

  const btnFrame = ds.tokens['frame.button']?.resolvedValue as GameFrameValue | undefined;
  const btnLip = btnFrame?.bottomLipDepth ?? 2;
  const btnStroke = btnFrame?.strokeWidth ?? 1.5;

  const slotPx = Math.max(54, Math.min(76, getDimPx(ds, 'sizing.slot.md', 64)));
  const controlPx = Math.max(32, Math.min(46, getDimPx(ds, 'sizing.control.md', 38)));
  const spaceMd = getDimPx(ds, 'spacing.md', 14);
  const spaceSm = getDimPx(ds, 'spacing.sm', 8);

  const canvasHex = getColorHex(ds, 'color.surface.canvas', '#111827');
  const focusHex = getColorHex(ds, 'color.border.focus', '#facc15');
  const accentHex = getColorHex(ds, 'color.accent.primary', '#60a5fa');
  const canvasL = ds.compiledColors['color.surface.canvas']?.oklch.l ?? 0.16;
  const isLightCanvas = canvasL > 0.62;

  const stHover = ds.tokens['interaction.hover']?.resolvedValue as GameInteractionStateValue | undefined;
  const stPressed = ds.tokens['interaction.pressed']?.resolvedValue as GameInteractionStateValue | undefined;
  const stFocused = ds.tokens['interaction.focused']?.resolvedValue as GameInteractionStateValue | undefined;
  const stSelected = ds.tokens['interaction.selected']?.resolvedValue as GameInteractionStateValue | undefined;
  const stDisabled = ds.tokens['interaction.disabled']?.resolvedValue as GameInteractionStateValue | undefined;

  const elev2 = ds.tokens['elevation.2']?.resolvedValue as GameElevationValue | undefined;
  const elev3 = ds.tokens['elevation.3']?.resolvedValue as GameElevationValue | undefined;
  const elev4 = ds.tokens['elevation.4']?.resolvedValue as GameElevationValue | undefined;
  const scrimMed = ds.tokens['scrim.medium']?.resolvedValue as GameScrimValue | undefined;

  const inPanel = ds.tokens['motion.in.panel']?.resolvedValue as MotionPhaseValue | undefined;
  const outPanel = ds.tokens['motion.out.panel']?.resolvedValue as MotionPhaseValue | undefined;
  const inModal = ds.tokens['motion.in.modal']?.resolvedValue as MotionPhaseValue | undefined;
  const outModal = ds.tokens['motion.out.modal']?.resolvedValue as MotionPhaseValue | undefined;
  const inItem = ds.tokens['motion.in.item']?.resolvedValue as MotionPhaseValue | undefined;

  const loopAmbient = ds.tokens['motion.loop.ambient']?.resolvedValue as MotionLoopValue | undefined;
  const loopFocus = ds.tokens['motion.loop.focus']?.resolvedValue as MotionLoopValue | undefined;
  const loopAttention = ds.tokens['motion.loop.attention']?.resolvedValue as MotionLoopValue | undefined;

  const fbHold = ds.tokens['motion.feedback.holdConfirm']?.resolvedValue as MotionFeedbackValue | undefined;
  const fbRepeat = ds.tokens['motion.feedback.repeatDamping']?.resolvedValue as MotionFeedbackValue | undefined;
  const fbLoading = ds.tokens['motion.feedback.loadingCrossfade']?.resolvedValue as MotionFeedbackValue | undefined;
  const fbBoundary = ds.tokens['motion.feedback.boundaryResistance']?.resolvedValue as MotionFeedbackValue | undefined;

  const activeInputProfile = ds.tokens[`motion.input.${pg.inputModality}`]?.resolvedValue as
    | MotionInputProfileValue
    | undefined;
  const a11yPolicy = ds.tokens['motion.accessibility.policy']?.resolvedValue as
    | MotionAccessibilityValue
    | undefined;

  const hoverScaleEffective =
    1 + ((stHover?.scale ?? 1.02) - 1) * (activeInputProfile?.hoverWeight ?? 1);
  const pressScaleEffective =
    1 - (1 - (stPressed?.scale ?? 0.97)) * (activeInputProfile?.pressScaleWeight ?? 1);
  const loopsEffectivelyPaused =
    pg.loopsPaused ||
    pg.motionTier === 'off' ||
    (pg.motionTier === 'reduced' && (a11yPolicy?.pauseAutonomousLoops ?? true));

  const cssVars = [
    `--lab-canvas:${getColorRgba(ds, 'color.surface.canvas', '#111827')}`,
    `--lab-panel:${getColorRgba(ds, 'color.surface.panel', '#1a2333')}`,
    `--lab-card:${getColorRgba(ds, 'color.surface.card', '#243044')}`,
    `--lab-elevated:${getColorRgba(ds, 'color.surface.elevated', '#28354b')}`,
    `--lab-inset:${getColorRgba(ds, 'color.surface.inset', '#0e1522')}`,
    `--lab-text:${getColorRgba(ds, 'color.text.primary', '#f8fafc')}`,
    `--lab-sub:${getColorRgba(ds, 'color.text.secondary', '#b6c1d0')}`,
    `--lab-muted:${getColorRgba(ds, 'color.text.muted', '#7c8ba1')}`,
    `--lab-on-accent:${getColorRgba(ds, 'color.text.onAccent', '#0f172a')}`,
    `--lab-accent:${getColorRgba(ds, 'color.accent.primary', '#60a5fa')}`,
    `--lab-accent2:${getColorRgba(ds, 'color.accent.secondary', '#818cf8')}`,
    `--lab-positive:${getColorRgba(ds, 'color.accent.positive', '#4ade80')}`,
    `--lab-warning:${getColorRgba(ds, 'color.accent.warning', '#fbbf24')}`,
    `--lab-danger:${getColorRgba(ds, 'color.accent.danger', '#f87171')}`,
    `--lab-border:${getColorRgba(ds, 'color.border.default', '#53677f')}`,
    `--lab-border-subtle:${getColorRgba(ds, 'color.border.subtle', '#334155')}`,
    `--lab-focus:${getColorRgba(ds, 'color.border.focus', '#facc15')}`,
    `--lab-font-display:${getFontStack(ds, 'display')}`,
    `--lab-font-ui:${getFontStack(ds, 'ui')}`,
    `--lab-font-mono:${getFontStack(ds, 'mono')}`,
    `--lab-btn-lip:${btnLip}px`,
    `--lab-btn-stroke:${btnStroke}px`,
    `--lab-slot-size:${slotPx}px`,
    `--lab-control-h:${controlPx}px`,
    `--lab-space-md:${spaceMd}px`,
    `--lab-space-sm:${spaceSm}px`,
    `--lab-hairline:${isLightCanvas ? 'rgba(15, 23, 42, 0.14)' : 'rgba(248, 250, 252, 0.12)'}`,
    `--lab-hover-scale:${hoverScaleEffective.toFixed(3)}`,
    `--lab-hover-y:${((stHover?.offsetYPx ?? -1) * (activeInputProfile?.hoverWeight ?? 1)).toFixed(1)}px`,
    `--lab-hover-bright:${(1 + (stHover?.lightnessDelta ?? 0.06) * 2).toFixed(2)}`,
    `--lab-press-scale:${pressScaleEffective.toFixed(3)}`,
    `--lab-press-y:${stPressed?.offsetYPx ?? 2}px`,
    `--lab-focus-ring-w:${stFocused?.ringWidthPx ?? 2}px`,
    `--lab-focus-ring-off:${stFocused?.ringOffsetPx ?? 2}px`,
    `--lab-disabled-op:${stDisabled?.opacity ?? 0.42}`,
    `--lab-disabled-sat:${stDisabled?.saturationScale ?? 0.35}`,
    `--lab-elev-2:${elevationShadowCss(elev2)}`,
    `--lab-elev-3:${elevationShadowCss(elev3)}`,
    `--lab-elev-4:${elevationShadowCss(elev4)}`,
    `--lab-scrim-bg:rgba(0,0,0,${(scrimMed?.dimOpacity ?? 0.56).toFixed(2)})`,
    `--lab-scrim-blur:${scrimMed?.blurPx ?? 6}px`,
    `--lab-loop-ambient-dur:${(loopAmbient?.periodMs ?? 3600) + (loopAmbient?.restIntervalMs ?? 0)}ms`,
    `--lab-loop-ambient-amp:${loopAmbient?.amplitude ?? 0.22}`,
    `--lab-loop-focus-dur:${(loopFocus?.periodMs ?? 1800) + (loopFocus?.restIntervalMs ?? 0)}ms`,
    `--lab-loop-focus-amp:${loopFocus?.amplitude ?? 0.45}`,
    `--lab-loop-attention-dur:${(loopAttention?.periodMs ?? 1100) + (loopAttention?.restIntervalMs ?? 2200)}ms`,
    `--lab-loop-attention-amp:${loopAttention?.amplitude ?? 0.72}`,
    `--lab-shimmer-dur:${fbLoading?.secondaryDurationMs ?? 1500}ms`,
  ].join(';');

  const dynamicShapeCss = `
    .lab-canvas .g-btn,
    .lab-canvas .g-tab,
    .lab-canvas .g-menu-btn,
    .lab-canvas .g-stepper-btn,
    .lab-canvas .g-select-trigger { ${btnShape} }
    .lab-canvas .g-input,
    .lab-canvas .g-gauge-track,
    .lab-canvas .g-option-row { ${inputShape} }
    .lab-canvas .g-slot { ${cardShape} }
    .lab-canvas .g-badge,
    .lab-canvas .g-gauge-fill,
    .lab-canvas .g-alert,
    .lab-canvas .g-keycap { ${badgeShape} }
  `;

  const selectedGroup = LAB_GROUPS.find((g) => g.id === pg.selectedId);

  const sectionWrap = (id: string, bodyHtml: string, headerToolsHtml = '') => {
    const meta = LAB_GROUPS.find((g) => g.id === id)!;
    const isInspected = pg.selectedId === id;
    return `
      <section
        class="lab-showcase-group ${isInspected ? 'is-inspected' : ''}"
        id="lab-sec-${id}"
        data-lab-inspect="${id}"
        tabindex="0"
      >
        <header class="lab-group-label">
          <span class="num">${meta.num}</span>
          <h3>${meta.name}</h3>
          ${headerToolsHtml ? `<div class="lab-group-tools">${headerToolsHtml}</div>` : ''}
          <span class="lab-group-peek">토큰 보기</span>
        </header>
        <div class="lab-group-stage">
          ${bodyHtml}
        </div>
      </section>
    `;
  };

  const stateMatrixItems = [
    { key: 'default', label: 'Default', style: '' },
    { key: 'hover', label: 'Hover', style: buildStateInlineStyle(stHover, focusHex, accentHex) },
    { key: 'pressed', label: 'Pressed', style: buildStateInlineStyle(stPressed, focusHex, accentHex) },
    { key: 'focused', label: 'Focused', style: buildStateInlineStyle(stFocused, focusHex, accentHex) },
    { key: 'selected', label: 'Selected', style: buildStateInlineStyle(stSelected, focusHex, accentHex) },
    { key: 'disabled', label: 'Disabled', style: buildStateInlineStyle(stDisabled, focusHex, accentHex) },
  ] as const;

  const panelPhaseAttrs = `data-in-dur="${inPanel?.durationMs ?? 220}" data-in-y="${inPanel?.offsetYPx ?? 12}" data-in-scale="${inPanel?.scaleFrom ?? 0.97}" data-in-ease="cubic-bezier(${(inPanel?.easing ?? [0.18, 0.9, 0.24, 1]).join(',')})" data-out-dur="${outPanel?.durationMs ?? 160}" data-out-y="${outPanel?.offsetYPx ?? 8}" data-out-scale="${outPanel?.scaleFrom ?? 0.98}" data-out-ease="cubic-bezier(${(outPanel?.easing ?? [0.4, 0, 1, 1]).join(',')})"`;
  const modalPhaseAttrs = `data-in-dur="${inModal?.durationMs ?? 260}" data-in-y="${inModal?.offsetYPx ?? 16}" data-in-scale="${inModal?.scaleFrom ?? 0.94}" data-in-ease="cubic-bezier(${(inModal?.easing ?? [0.22, 1.12, 0.36, 1]).join(',')})" data-out-dur="${outModal?.durationMs ?? 180}" data-out-y="${outModal?.offsetYPx ?? 10}" data-out-scale="${outModal?.scaleFrom ?? 0.95}" data-out-ease="cubic-bezier(${(outModal?.easing ?? [0.4, 0, 1, 1]).join(',')})"`;
  const itemPhaseAttrs = `data-in-dur="${inItem?.durationMs ?? 180}" data-in-y="${inItem?.offsetYPx ?? 8}" data-in-scale="${inItem?.scaleFrom ?? 0.96}" data-in-stagger="${inItem?.staggerMs ?? 36}" data-in-max-stagger="${inItem?.maxTotalStaggerMs ?? 420}" data-in-stagger-curve="${inItem?.staggerCurve ?? 'easeOut'}" data-in-ease="cubic-bezier(${(inItem?.easing ?? [0.18, 0.9, 0.24, 1]).join(',')})"`;

  const renderSlotItems = (count: 6 | 12) => {
    const items: string[] = [];
    for (let i = 0; i < count; i++) {
      const num = String(i + 1).padStart(2, '0');
      if (i === 0) {
        items.push(`
          <button type="button" class="g-slot selected" data-lab-slot="${i}" aria-pressed="true">
            <span class="g-slot-glyph g-mono">${num}</span>
            <span class="g-slot-tag">선택</span>
          </button>
        `);
      } else if (i === count - 2) {
        items.push(`
          <button type="button" class="g-slot empty" data-lab-slot="${i}" aria-pressed="false" aria-label="빈 슬롯">
            <span class="g-slot-glyph">${icon('plus', 16)}</span>
          </button>
        `);
      } else if (i === count - 1) {
        items.push(`
          <button type="button" class="g-slot locked" disabled aria-label="잠긴 슬롯">
            <span class="g-slot-glyph">${icon('lock', 15)}</span>
          </button>
        `);
      } else {
        const badgeCount = i % 3 === 2 ? `×${(i + 1) * 2}` : '';
        items.push(`
          <button type="button" class="g-slot" data-lab-slot="${i}" aria-pressed="false">
            <span class="g-slot-glyph g-mono">${num}</span>
            ${badgeCount ? `<span class="g-slot-count g-mono">${badgeCount}</span>` : ''}
          </button>
        `);
      }
    }
    return items.join('');
  };

  return `
    <main
      class="gdt-pg-shell ${editingPath ? 'drawer-open' : ''} ${loopsEffectivelyPaused ? 'is-loops-paused' : ''} tier-${pg.motionTier} input-${pg.inputModality}"
      data-motion-tier="${pg.motionTier}"
      data-loops-paused="${loopsEffectivelyPaused ? '1' : '0'}"
      data-input-modality="${pg.inputModality}"
      data-motion-scheme="${pg.motionScheme}"
    >
      <div class="lab-bar">
        <nav class="lab-jump-pills" aria-label="컴포넌트 바로가기">
          ${LAB_GROUPS.map(
            (g) => `
              <button
                type="button"
                class="lab-jump-pill ${pg.selectedId === g.id ? 'active' : ''}"
                data-lab-category="${g.id}"
              >
                <span class="num">${g.num}</span>
                <span>${g.shortName}</span>
              </button>
            `
          ).join('')}
        </nav>
      </div>

      <div class="lab-env-bar" aria-label="UX 모션 테스트 환경">
        <div class="lab-env-group">
          <span class="lab-env-lbl">모션 등급</span>
          <div class="lab-seg">
            <button type="button" class="lab-seg-btn ${pg.motionTier === 'full' ? 'active' : ''}" data-lab-env-tier="full">전체</button>
            <button type="button" class="lab-seg-btn ${pg.motionTier === 'reduced' ? 'active' : ''}" data-lab-env-tier="reduced">축소</button>
            <button type="button" class="lab-seg-btn ${pg.motionTier === 'off' ? 'active' : ''}" data-lab-env-tier="off">끔</button>
          </div>
        </div>

        <div class="lab-env-group">
          <span class="lab-env-lbl">자율 루프</span>
          <button
            type="button"
            class="lab-seg-toggle ${pg.loopsPaused ? 'active' : ''}"
            data-lab-env-loops="1"
            aria-pressed="${pg.loopsPaused ? 'true' : 'false'}"
          >${pg.loopsPaused ? '정지됨' : '재생 중'}</button>
        </div>

        <div class="lab-env-group">
          <span class="lab-env-lbl">입력 장치</span>
          <div class="lab-seg">
            <button type="button" class="lab-seg-btn ${pg.inputModality === 'pointer' ? 'active' : ''}" data-lab-env-input="pointer">Pointer</button>
            <button type="button" class="lab-seg-btn ${pg.inputModality === 'gamepad' ? 'active' : ''}" data-lab-env-input="gamepad">Gamepad</button>
            <button type="button" class="lab-seg-btn ${pg.inputModality === 'touch' ? 'active' : ''}" data-lab-env-input="touch">Touch</button>
          </div>
        </div>

        <div class="lab-env-group">
          <span class="lab-env-lbl">모션 스킴</span>
          <div class="lab-seg">
            <button type="button" class="lab-seg-btn ${pg.motionScheme === 'productive' ? 'active' : ''}" data-lab-env-scheme="productive">Productive</button>
            <button type="button" class="lab-seg-btn ${pg.motionScheme === 'expressive' ? 'active' : ''}" data-lab-env-scheme="expressive">Expressive</button>
          </div>
        </div>

        <span class="lab-env-meta">스케일 ${Math.round((activeInputProfile?.motionScale ?? 1) * 100)}% · 포커스 이동 ${activeInputProfile?.focusTravelMs ?? 0}ms</span>
      </div>

      <div
        class="lab-canvas"
        id="gdt-pg-scroll"
        style="${escapeHtml(cssVars)};background-color:${escapeHtml(canvasHex)};"
      >
        <style>${dynamicShapeCss}</style>

        <div class="lab-canvas-inner">
          ${sectionWrap(
            'buttons',
            `
              <div class="lab-flex-row">
                <button type="button" class="g-btn primary">확인</button>
                <button type="button" class="g-btn secondary">보조 동작</button>
                <button type="button" class="g-btn ghost">취소</button>
                <button type="button" class="g-btn toggle" data-lab-toggle="1" aria-pressed="true">선택됨</button>
                <button type="button" class="g-btn icon-only" aria-label="설정">${icon('sliders', 15)}</button>
                <button type="button" class="g-btn secondary" disabled>비활성</button>
              </div>
              <div class="lab-subblock-bar">
                <span class="lab-sublabel">조작 안전장치</span>
                <div class="lab-flex-row">
                  <button
                    type="button"
                    class="g-btn g-hold-btn"
                    data-lab-hold-btn="1"
                    data-hold-dur="${fbHold?.durationMs ?? 720}"
                    data-hold-rollback="${fbHold?.secondaryDurationMs ?? 200}"
                  >
                    <span class="g-hold-fill" data-lab-hold-fill="1"></span>
                    <span class="g-hold-label" data-lab-hold-label="1">길게 눌러 확정 (${fbHold?.durationMs ?? 720}ms)</span>
                  </button>
                  <button
                    type="button"
                    class="g-btn secondary g-repeat-btn"
                    data-lab-repeat-btn="1"
                    data-repeat-window="${fbRepeat?.durationMs ?? 1200}"
                    data-repeat-decay="${fbRepeat?.factor ?? 0.65}"
                    data-repeat-min="${fbRepeat?.minScale ?? 0.35}"
                  >
                    <span>연타 감쇠 테스트</span>
                    <code class="g-mono g-repeat-badge" data-lab-repeat-badge="1">100%</code>
                  </button>
                </div>
              </div>
              <div class="lab-subblock-bar">
                <span class="lab-sublabel">상태 반응</span>
                <div class="lab-state-matrix">
                  ${stateMatrixItems
                    .map(
                      (s) => `
                        <div class="lab-state-cell">
                          <div class="g-btn secondary g-state-specimen" style="${escapeHtml(s.style)}">${s.label}</div>
                          <code class="g-mono">${s.key}</code>
                        </div>
                      `
                    )
                    .join('')}
                </div>
              </div>
            `,
            `<button type="button" class="lab-mini-action" data-lab-reject-demo="1">${icon('spark', 11)} 거절 흔들림</button>`
          )}

          ${sectionWrap(
            'panels',
            `
              <div class="lab-two-col" data-lab-panel-stage="1" ${panelPhaseAttrs}>
                <div class="g-panel" style="${escapeHtml(panelStyle.style)};box-shadow:var(--lab-elev-2);">
                  ${panelStyle.ornamentsSvg}
                  <div class="g-panel-content">
                    <div class="g-panel-eyebrow">PANEL HEADER</div>
                    <h4 class="g-display-title">기본 패널 제목</h4>
                    <p class="g-body-copy">기본 컨테이너 패널은 표면 질감, 테두리, 고도 그림자, In/Loop/Out 전환 규격이 결합되어 동작합니다.</p>
                    <div class="g-stat-strip">
                      <span><small>항목 A</small><strong>142</strong></span>
                      <span><small>항목 B</small><strong>86</strong></span>
                      <span><small>비율</small><strong>24%</strong></span>
                    </div>
                  </div>
                </div>

                <div class="g-card" style="${escapeHtml(cardStyle.style)};box-shadow:var(--lab-elev-2);">
                  ${cardStyle.ornamentsSvg}
                  <div class="g-panel-content">
                    <div class="g-card-top">
                      <h4 class="g-card-title">항목 카드</h4>
                      <span class="g-badge accent">강조</span>
                    </div>
                    <p class="g-body-copy">카드는 목록 항목이나 선택 옵션처럼 패널보다 한 단계 가벼운 컨테이너 역할을 합니다.</p>
                    <div class="g-mono-line">+250 · 120 / 500</div>
                  </div>
                </div>
              </div>
            `,
            `
              <button type="button" class="lab-mini-action" data-lab-panel-play="in">${icon('play', 10)} In</button>
              <button type="button" class="lab-mini-action" data-lab-panel-play="out">${icon('play', 10)} Out→In</button>
              <button type="button" class="lab-mini-action" data-lab-toggle-loop="ambient" aria-pressed="false">Loop: Ambient</button>
            `
          )}

          ${sectionWrap(
            'gauges',
            `
              <div class="lab-gauge-grid ${pg.loadingSkeleton ? 'is-skeleton' : ''}" data-lab-gauge-stage="1">
                <div class="g-gauge" data-gauge-id="primary">
                  <div class="g-gauge-head">
                    <span>정상 지표 (트레일 + 수치 롤링)</span>
                    <strong class="g-mono" data-gauge-label="primary" data-gauge-val="780">780 / 1,000</strong>
                  </div>
                  <div class="g-gauge-track">
                    <div class="g-gauge-lag" data-gauge-lag="primary" style="width:78%;"></div>
                    <div class="g-gauge-fill positive" data-gauge-fill="primary" style="width:78%;"></div>
                  </div>
                </div>

                <div class="g-gauge" data-gauge-id="accent">
                  <div class="g-gauge-head">
                    <span>진행 지표 (트레일 + 수치 롤링)</span>
                    <strong class="g-mono" data-gauge-label="accent" data-gauge-val="450">450 / 1,000</strong>
                  </div>
                  <div class="g-gauge-track">
                    <div class="g-gauge-lag" data-gauge-lag="accent" style="width:45%;"></div>
                    <div class="g-gauge-fill accent" data-gauge-fill="accent" style="width:45%;"></div>
                  </div>
                </div>

                <div class="g-gauge">
                  <div class="g-gauge-head">
                    <span>주의 지표</span>
                    <strong class="g-mono">32%</strong>
                  </div>
                  <div class="g-gauge-track">
                    <div class="g-gauge-fill warning" style="width:32%;"></div>
                  </div>
                </div>

                <div class="g-gauge">
                  <div class="g-gauge-head">
                    <span>경고 지표</span>
                    <strong class="g-mono">15%</strong>
                  </div>
                  <div class="g-gauge-track">
                    <div class="g-gauge-fill danger" style="width:15%;"></div>
                  </div>
                </div>
              </div>
            `,
            `
              <button type="button" class="lab-mini-action" data-lab-gauge-step="-22">-22% 감소</button>
              <button type="button" class="lab-mini-action" data-lab-gauge-step="22">+22% 회복</button>
              <button type="button" class="lab-mini-action" data-lab-skeleton-toggle="1" aria-pressed="${pg.loadingSkeleton ? 'true' : 'false'}">${pg.loadingSkeleton ? '로딩 중 → 라이브 전환' : '스켈레톤 로딩 전환'}</button>
            `
          )}

          ${sectionWrap(
            'slots',
            `
              <div class="lab-slot-stage-wrap" data-lab-slot-stage="1" ${itemPhaseAttrs}>
                <div class="g-focus-travel-ring" data-lab-focus-ring="1" aria-hidden="true"></div>
                <div class="lab-flex-row lab-slot-grid">
                  ${renderSlotItems(pg.slotCount)}
                </div>
              </div>
            `,
            `
              <button type="button" class="lab-mini-action" data-lab-slot-count="1">${pg.slotCount}개 슬롯 (예산 ≤${inItem?.maxTotalStaggerMs ?? 420}ms)</button>
              <button type="button" class="lab-mini-action" data-lab-slot-stagger="1">${icon('play', 10)} 순차 등장 (Stagger)</button>
              <button type="button" class="lab-mini-action" data-lab-toggle-loop="focus" aria-pressed="false">Loop: Focus</button>
            `
          )}

          ${sectionWrap(
            'inputs',
            `
              <div class="lab-two-col">
                <div class="lab-form-stack">
                  <div class="g-option-row">
                    <div class="g-option-label">
                      <strong>품질 단계</strong>
                      <small>좌우 스텝퍼 선택 컨트롤</small>
                    </div>
                    <div class="g-stepper" data-lab-stepper="quality" data-options="낮음|보통|높음|최고" data-idx="2">
                      <button type="button" class="g-stepper-btn" data-stepper-dir="-1" aria-label="이전">‹</button>
                      <span class="g-stepper-val g-mono" data-stepper-out="1">높음</span>
                      <button type="button" class="g-stepper-btn" data-stepper-dir="1" aria-label="다음">›</button>
                    </div>
                  </div>

                  <div class="g-option-row">
                    <div class="g-option-label">
                      <strong>드롭다운 메뉴</strong>
                      <small>Floating 레이어 (L2 · E3)</small>
                    </div>
                    <div class="g-select-wrap" data-lab-dropdown="1">
                      <button type="button" class="g-select-trigger" data-dropdown-toggle="1" aria-expanded="false">
                        <span data-dropdown-label="1">표준 모드</span>
                        <span>▾</span>
                      </button>
                      <div class="g-select-menu" data-dropdown-menu="1" hidden>
                        <button type="button" class="g-select-opt active" data-dropdown-opt="표준 모드">표준 모드</button>
                        <button type="button" class="g-select-opt" data-dropdown-opt="고대비 모드">고대비 모드</button>
                        <button type="button" class="g-select-opt" data-dropdown-opt="컴팩트 모드">컴팩트 모드</button>
                      </div>
                    </div>
                  </div>

                  <label class="g-field">
                    <span>비율 조절 <strong class="g-mono" data-lab-range-out="1">65%</strong></span>
                    <input type="range" class="g-range" min="0" max="100" value="65" data-lab-range="1" />
                  </label>

                  <label class="g-field">
                    <span>텍스트 입력</span>
                    <input type="text" class="g-input" value="샘플 텍스트" placeholder="내용 입력" />
                  </label>
                </div>

                <div class="lab-form-stack">
                  <div class="g-option-row">
                    <div class="g-option-label">
                      <strong>토글 스위치</strong>
                      <small>ON/OFF 상태 전환</small>
                    </div>
                    <input type="checkbox" class="g-switch" checked />
                  </div>
                  <div class="g-option-row">
                    <div class="g-option-label">
                      <strong>체크박스 항목</strong>
                      <small>복수 선택 항목</small>
                    </div>
                    <input type="checkbox" class="g-checkbox" checked />
                  </div>
                  <div class="g-scroll-box">
                    <div class="g-scroll-head">스크롤 리스트 컨테이너 (Custom Scrollbar)</div>
                    <div class="g-scroll-list">
                      <div class="g-scroll-item active"><span>항목 01 · 활성 상태</span><code class="g-mono">ON</code></div>
                      <div class="g-scroll-item"><span>항목 02 · 기본 행</span><code class="g-mono">120</code></div>
                      <div class="g-scroll-item"><span>항목 03 · 보조 행</span><code class="g-mono">84</code></div>
                      <div class="g-scroll-item"><span>항목 04 · 확장 행</span><code class="g-mono">64</code></div>
                      <div class="g-scroll-item"><span>항목 05 · 하단 행</span><code class="g-mono">32</code></div>
                    </div>
                  </div>
                  <div
                    class="g-rubber-box"
                    data-lab-rubber-track="1"
                    data-rubber-coeff="${fbBoundary?.factor ?? 0.35}"
                    data-rubber-dur="${fbBoundary?.durationMs ?? 280}"
                  >
                    <div class="g-rubber-head">
                      <span>소프트 경계 저항 (드래그 후 놓아 스프링 복귀)</span>
                      <code class="g-mono" data-lab-rubber-out="1">0px</code>
                    </div>
                    <div class="g-rubber-rail">
                      <div class="g-rubber-pill" data-lab-rubber-pill="1">↔ 좌우로 당겨보기</div>
                    </div>
                  </div>
                </div>
              </div>
            `
          )}

          ${sectionWrap(
            'navigation',
            `
              <div class="lab-two-col">
                <div class="lab-form-stack">
                  <div class="g-tabs" role="tablist">
                    <button type="button" class="g-tab" data-lab-tab="catA" data-tab-idx="0" aria-pressed="true">카테고리 A</button>
                    <button type="button" class="g-tab" data-lab-tab="catB" data-tab-idx="1" aria-pressed="false">카테고리 B</button>
                    <button type="button" class="g-tab" data-lab-tab="catC" data-tab-idx="2" aria-pressed="false">카테고리 C</button>
                  </div>
                  <div class="g-tab-viewport">
                    <div class="g-tab-note" data-lab-tab-note="1" data-cur-idx="0">카테고리 A · 활성 항목 12건 (연속 클릭 시 즉시 방향 선회)</div>
                  </div>
                  <div class="g-keycap-bar">
                    <span class="g-keycap-hint"><kbd class="g-keycap">Enter</kbd> 확인</span>
                    <span class="g-keycap-hint"><kbd class="g-keycap">ESC</kbd> 뒤로</span>
                    <span class="g-keycap-hint"><kbd class="g-keycap">Tab</kbd> 카테고리 전환</span>
                    <span class="g-keycap-hint"><kbd class="g-keycap">Space</kbd> 적용</span>
                  </div>
                </div>

                <div class="lab-form-stack">
                  <div class="g-topo-demo-card">
                    <div class="g-topo-demo-head">
                      <span>계층 진입/복귀 (Hierarchical Push)</span>
                      <button type="button" class="lab-mini-action" data-lab-push-toggle="1">상세 진입 →</button>
                    </div>
                    <div class="g-topo-demo-stage" data-lab-push-stage="0">
                      <div class="g-topo-layer is-root" data-lab-push-root="1">상위 목록 화면</div>
                      <div class="g-topo-layer is-detail" data-lab-push-detail="1" hidden>하위 상세 화면</div>
                    </div>
                  </div>
                  <div class="g-topo-demo-card">
                    <div class="g-topo-demo-head">
                      <span>공유 컨테이너 변형 (Shared Container)</span>
                      <button type="button" class="lab-mini-action" data-lab-shared-toggle="1">확장 / 축소</button>
                    </div>
                    <div class="g-shared-box" data-lab-shared-box="collapsed">
                      <strong>선택 카드 → 상세 컨테이너</strong>
                      <small>위치와 크기가 끊기지 않고 동일 객체로 연속 변형됩니다.</small>
                    </div>
                  </div>
                </div>
              </div>
            `
          )}

          ${sectionWrap(
            'overlays',
            `
              <div class="lab-two-col">
                <div class="g-dialog" style="${escapeHtml(elevatedStyle.style)};background-color:var(--lab-elevated);box-shadow:var(--lab-elev-4);">
                  ${elevatedStyle.ornamentsSvg}
                  <div class="g-panel-content">
                    <h4 class="g-display-title">변경 사항을 적용할까요?</h4>
                    <p class="g-body-copy">현재 설정이 저장되며 이전 값으로 언제든 되돌릴 수 있습니다.</p>
                    <div class="lab-flex-row" style="margin-top:4px;">
                      <button type="button" class="g-btn primary" data-lab-open-modal="1">실제 모달로 열기</button>
                      <button type="button" class="g-btn ghost">취소</button>
                    </div>
                  </div>
                </div>

                <div class="g-tooltip" style="${escapeHtml(tooltipStyle.style)};background-color:var(--lab-elevated);box-shadow:var(--lab-elev-3);">
                  ${tooltipStyle.ornamentsSvg}
                  <div class="g-panel-content">
                    <div class="g-card-top">
                      <strong class="g-card-title">상세 정보 제목</strong>
                      <span class="g-mono" style="color:var(--lab-positive);">+28%</span>
                    </div>
                    <p class="g-body-copy">선택한 항목에 대한 보조 설명과 상태 요약이 표시되는 오버레이 카드입니다.</p>
                    <small class="g-muted-copy">보조 메타 · 4.2</small>
                  </div>
                </div>
              </div>
            `,
            `<button type="button" class="lab-mini-action" data-lab-open-modal="1">${icon('layers', 11)} 모달 + 스크림 체험</button>`
          )}

          ${sectionWrap(
            'feedback',
            `
              <div class="lab-form-stack">
                <div class="lab-flex-row">
                  <span class="g-badge accent" data-lab-attention-target="1">주요 강조 · 미확인</span>
                  <span class="g-badge positive">정상 · 완료</span>
                  <span class="g-badge warning">주의 · 대기</span>
                  <span class="g-badge danger">경고 · 오류</span>
                </div>
                <div class="lab-two-col">
                  <div class="g-alert positive"><strong>작업 완료</strong> · 변경 사항이 정상적으로 반영되었습니다.</div>
                  <div class="g-alert danger"><strong>처리 불가</strong> · 입력 조건을 확인한 뒤 다시 시도하세요.</div>
                </div>
              </div>
            `,
            `<button type="button" class="lab-mini-action" data-lab-toggle-loop="attention" aria-pressed="false">Loop: Attention</button>`
          )}
        </div>

        <div class="lab-live-modal-backdrop" data-lab-modal-backdrop="1" hidden>
          <div
            class="g-dialog lab-live-modal-box"
            data-lab-modal-box="1"
            ${modalPhaseAttrs}
            style="${escapeHtml(elevatedStyle.style)};background-color:var(--lab-elevated);box-shadow:var(--lab-elev-4);"
          >
            ${elevatedStyle.ornamentsSvg}
            <div class="g-panel-content">
              <div class="g-panel-eyebrow">L3 MODAL · SCRIM.MEDIUM · MOTION.IN/OUT.MODAL</div>
              <h4 class="g-display-title">모달 전환 · 분리막 테스트</h4>
              <p class="g-body-copy">배경 분리막(Scrim)의 어둡기·블러와 모달 진입(In)/퇴장(Out) 곡선, 그리고 모달 전용 사운드가 동시에 결합되어 재생됩니다.</p>
              <div class="lab-flex-row" style="margin-top:8px;justify-content:flex-end;">
                <button type="button" class="g-btn ghost" data-lab-close-modal="1">닫기 (Out)</button>
                <button type="button" class="g-btn primary" data-lab-close-modal="confirm">확인 적용</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <aside
        class="lab-token-popover"
        ${selectedGroup ? '' : 'hidden'}
        aria-label="선택한 컴포넌트의 적용 토큰"
      >
        ${selectedGroup ? renderLabPopoverContent(ds, selectedGroup.id) : ''}
      </aside>

      ${editingPath ? renderSlideOverTokenDrawer(ds, editingPath) : ''}
    </main>
  `;
}
