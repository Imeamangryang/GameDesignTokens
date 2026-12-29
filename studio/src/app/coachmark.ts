/**
 * @gdt/studio — Forced Per-Stage Spotlight Coachmark Onboarding
 * Highlights each real UI area step-by-step on first entry into Stages 01–04.
 */

import { icon } from '../icons.js';
import { escapeHtml } from '../shared/html.js';
import type { StudioContext } from './context.js';
import { saveSeenStages, type AppState, type StudioStage } from './state.js';

export interface CoachmarkStepSpec {
  id: string;
  selector: string;
  title: string;
  body: string;
  padding?: number;
  preferPlacement?: 'bottom' | 'top' | 'right' | 'left';
}

interface ResolvedCoachmarkStep extends CoachmarkStepSpec {
  target: HTMLElement;
}

const STAGE_BADGE_LABELS: Record<StudioStage, string> = {
  1: '01 컨셉 · 시안',
  2: '02 디자인 토큰',
  3: '03 컴포넌트 랩',
  4: '04 UI 목업',
};

const COACHMARK_ROOT_ID = 'gdt-coachmark-root';

function getCandidateStepsForStage(state: AppState, root: HTMLElement): CoachmarkStepSpec[] {
  if (state.stage === 1) {
    const hasDrafts = state.draftSession.drafts.length > 0;
    if (!hasDrafts) {
      return [
        {
          id: 's1-input',
          selector: '#gdt-concept-chat-input',
          title: '게임 UI 컨셉 입력',
          body: '만들고 싶은 게임의 장르, 플랫폼, 분위기나 핵심 인상을 자유롭게 적어 시작합니다.',
          padding: 6,
          preferPlacement: 'bottom',
        },
        {
          id: 's1-attach',
          selector: '.gdt-composer-attach-btn',
          title: '레퍼런스 이미지 첨부',
          body: '참고 스크린샷을 선택하거나 Ctrl+V로 붙여넣으면 색감·형태·서체 특징을 시안에 반영합니다.',
          padding: 6,
          preferPlacement: 'top',
        },
        {
          id: 's1-send',
          selector: '.gdt-codex-send-btn',
          title: '4종 시안 생성',
          body: '입력이 끝나면 4가지 방향의 UI 시안을 생성해 한눈에 비교할 수 있습니다.',
          padding: 6,
          preferPlacement: 'top',
        },
        {
          id: 's1-ai',
          selector: '.gdt-ai-chip',
          title: 'AI 연결 설정',
          body: 'PC에 설치된 Claude · Codex · Gemini CLI 또는 설치 없는 내장 체험 모드를 여기서 전환합니다.',
          padding: 6,
          preferPlacement: 'bottom',
        },
      ];
    }
    return [
      {
        id: 's1-grid',
        selector: '.gdt-draft-grid, .gdt-mixed-stage',
        title: '4종 시안 비교 · 선택',
        body: '생성된 시안을 클릭해 선택하거나, 마음에 드는 시안을 [기준 고정]해 다음 수정의 축으로 삼습니다.',
        padding: 8,
        preferPlacement: 'bottom',
      },
      {
        id: 's1-dock',
        selector: '.gdt-codex-composer',
        title: '채팅으로 시안 다듬기',
        body: '색감, 여백, 대비 등 바꾸고 싶은 방향을 입력하면 다음 라운드 시안이 업데이트됩니다.',
        padding: 8,
        preferPlacement: 'top',
      },
      {
        id: 's1-next',
        selector: '[data-materialize-target="2"]',
        title: '디자인 토큰으로 확정',
        body: '선택한 시안을 02 디자인 토큰 체계로 구체화해 본격적인 규칙 편집으로 넘어갑니다.',
        padding: 6,
        preferPlacement: 'bottom',
      },
    ];
  }

  if (state.stage === 2) {
    return [
      {
        id: 's2-pills',
        selector: '.gdt-core-pills',
        title: '8대 디자인 토큰 카테고리',
        body: '색상, 타이포, 형태, 표면, 간격, 레이어, 애니메이션, 사운드 섹션으로 빠르게 이동합니다.',
        padding: 6,
        preferPlacement: 'bottom',
      },
      {
        id: 's2-card',
        selector: '.gdt-elevation-card, .gdt-swatch-tile',
        title: '토큰 클릭 즉시 편집',
        body: '원하는 토큰 카드를 클릭하면 우측 편집 패널이 열리고, 수정값은 컴포넌트와 목업에 실시간 반영됩니다.',
        padding: 6,
        preferPlacement: 'right',
      },
      {
        id: 's2-export',
        selector: '[data-open-export="1"]',
        title: '엔진 · AI 핸드오프 내보내기',
        body: '정리된 토큰을 Unreal, Unity, Godot, Web CSS 및 AI 에이전트 브리핑 파일로 한 번에 내보냅니다.',
        padding: 6,
        preferPlacement: 'bottom',
      },
    ];
  }

  if (state.stage === 3) {
    return [
      {
        id: 's3-pills',
        selector: '.lab-jump-pills',
        title: 'UI 컴포넌트 바로가기',
        body: '버튼, 패널, 게이지, 슬롯, 옵션, 전환, 모달, 알림 등 핵심 부품 영역으로 즉시 점프합니다.',
        padding: 6,
        preferPlacement: 'bottom',
      },
      {
        id: 's3-env',
        selector: '.lab-env-bar',
        title: '모션 · 입력 환경 시뮬레이션',
        body: '모션 등급, 자율 루프, 입력 장치(Pointer/Gamepad/Touch)를 바꿔가며 실제 반응감을 점검합니다.',
        padding: 6,
        preferPlacement: 'bottom',
      },
      {
        id: 's3-group',
        selector: '.lab-showcase-group',
        title: '직접 조작 & 연결 토큰 수정',
        body: '컴포넌트를 눌러 상태와 사운드를 확인하고, 섹션 헤더를 클릭하면 연결된 토큰을 바로 수정할 수 있습니다.',
        padding: 8,
        preferPlacement: 'bottom',
      },
    ];
  }

  // Stage 04: UI 목업 (picker / pending / authored)
  if (root.querySelector('.gdt-sp-main')) {
    return [
      {
        id: 's4-custom',
        selector: '.gdt-sp-custom-bar',
        title: '커스텀 화면 직접 추가',
        body: '카탈로그에 없는 고유 화면은 이름과 분류·레이어를 지정해 프로젝트 목록에 바로 추가합니다.',
        padding: 6,
        preferPlacement: 'bottom',
      },
      {
        id: 's4-filter',
        selector: '.gdt-sp-filter-row',
        title: '검색 및 카테고리 필터',
        body: '화면 이름으로 검색하거나 7개 게임 UI 카테고리 탭으로 필요한 화면만 빠르게 찾습니다.',
        padding: 6,
        preferPlacement: 'bottom',
      },
      {
        id: 's4-card',
        selector: '.gdt-sp-card',
        title: '필요한 화면 체크',
        body: '제작할 게임 화면을 체크하면 좌측 목록에 등록되며, 현재 디자인 토큰 기준으로 AI가 목업을 작성합니다.',
        padding: 6,
        preferPlacement: 'bottom',
      },
      {
        id: 's4-sidebar',
        selector: '#gdt-sv-sidebar',
        title: '내 게임 화면 목록',
        body: '선택한 화면들이 여기에 모입니다. 항목을 눌러 AI 목업을 생성하고 결과를 검증하세요.',
        padding: 6,
        preferPlacement: 'right',
      },
    ];
  }

  if (root.querySelector('.gdt-blank-guide')) {
    return [
      {
        id: 's4p-sidebar',
        selector: '#gdt-sv-sidebar',
        title: '내 게임 화면 목록',
        body: '화면 간 이동과 상단 버튼으로 카탈로그를 다시 열어 화면을 추가·제거할 수 있습니다.',
        padding: 6,
        preferPlacement: 'right',
      },
      {
        id: 's4p-note',
        selector: '#gdt-blank-screen-note',
        title: '화면 구성 메모',
        body: '꼭 넣어야 할 기능이나 레이아웃 우선순위가 있다면 간단히 적어 생성에 반영할 수 있습니다.',
        padding: 6,
        preferPlacement: 'bottom',
      },
      {
        id: 's4p-actions',
        selector: '.gdt-blank-actions',
        title: 'AI UI 목업 생성',
        body: '현재 디자인 토큰을 적용한 실제 화면 목업을 바로 생성하거나 외부 AI용 요청을 복사합니다.',
        padding: 8,
        preferPlacement: 'top',
      },
    ];
  }

  return [
    {
      id: 's4a-sidebar',
      selector: '#gdt-sv-sidebar',
      title: '화면 전환 및 추가',
      body: '프로젝트의 다른 UI 목업으로 전환하거나 새 게임 화면을 추가합니다.',
      padding: 6,
      preferPlacement: 'right',
    },
    {
      id: 's4a-stage',
      selector: '#gdt-screen-stage-outer',
      title: '실시간 UI 목업 스테이지',
      body: '디자인 토큰이 적용된 실제 게임 화면을 뷰어 모드에서 직접 클릭하고 조작하며 검증합니다.',
      padding: 6,
      preferPlacement: 'bottom',
    },
    {
      id: 's4a-mode',
      selector: '.gdt-sv-mode-switch',
      title: '뷰어 · 피드백 모드 전환',
      body: '[피드백]으로 전환해 수정할 요소를 클릭·드래그하고 메모를 남기면 AI가 화면에 바로 반영합니다.',
      padding: 6,
      preferPlacement: 'bottom',
    },
  ];
}

function isElementVisible(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function resolveVisibleSteps(state: AppState, root: HTMLElement): ResolvedCoachmarkStep[] {
  const candidates = getCandidateStepsForStage(state, root);
  const resolved: ResolvedCoachmarkStep[] = [];
  for (const step of candidates) {
    const el =
      root.querySelector<HTMLElement>(step.selector) ??
      document.querySelector<HTMLElement>(step.selector);
    if (el && isElementVisible(el)) {
      resolved.push({ ...step, target: el });
    }
  }
  return resolved;
}

export function isCoachmarkActive(state: AppState): boolean {
  if (state.aiModalOpen || state.exportModalOpen || Boolean(state.aiBusyLabel)) {
    return false;
  }
  return state.coachmarkForcedOpen || !state.seenStages[state.stage];
}

function ensureCoachmarkContainer(): HTMLElement {
  let el = document.getElementById(COACHMARK_ROOT_ID);
  if (!el) {
    el = document.createElement('div');
    el.id = COACHMARK_ROOT_ID;
    el.className = 'gdt-cm-root';
    el.hidden = true;
    document.body.appendChild(el);
  }
  return el;
}

function hideCoachmark(root: HTMLElement): void {
  root.inert = false;
  const el = document.getElementById(COACHMARK_ROOT_ID);
  if (el) {
    el.hidden = true;
    el.innerHTML = '';
  }
}

function computeCardPosition(
  spot: { left: number; top: number; width: number; height: number },
  cardW: number,
  cardH: number,
  prefer: CoachmarkStepSpec['preferPlacement'] = 'bottom'
): { left: number; top: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const gap = 14;
  const edge = 16;

  const spotRight = spot.left + spot.width;
  const spotBottom = spot.top + spot.height;
  const spotCenterX = spot.left + spot.width / 2;
  const spotCenterY = spot.top + spot.height / 2;

  const spaceBottom = vh - spotBottom - gap - edge;
  const spaceTop = spot.top - gap - edge;
  const spaceRight = vw - spotRight - gap - edge;
  const spaceLeft = spot.left - gap - edge;

  const fits: Record<'bottom' | 'top' | 'right' | 'left', boolean> = {
    bottom: spaceBottom >= cardH,
    top: spaceTop >= cardH,
    right: spaceRight >= cardW,
    left: spaceLeft >= cardW,
  };

  const order = [prefer, 'bottom', 'top', 'right', 'left'] as const;

  const chosen = order.find((p) => fits[p]);

  let left = spotCenterX - cardW / 2;
  let top = spotBottom + gap;

  if (chosen === 'bottom') {
    left = spotCenterX - cardW / 2;
    top = spotBottom + gap;
  } else if (chosen === 'top') {
    left = spotCenterX - cardW / 2;
    top = spot.top - cardH - gap;
  } else if (chosen === 'right') {
    left = spotRight + gap;
    top = spotCenterY - cardH / 2;
  } else if (chosen === 'left') {
    left = spot.left - cardW - gap;
    top = spotCenterY - cardH / 2;
  } else {
    // Huge element filling viewport: anchor cleanly near bottom-center
    left = (vw - cardW) / 2;
    top = vh - cardH - 28;
  }

  left = Math.max(edge, Math.min(vw - cardW - edge, left));
  top = Math.max(edge, Math.min(vh - cardH - edge, top));

  return { left: Math.round(left), top: Math.round(top) };
}

export function syncCoachmarkOverlay(root: HTMLElement, state: AppState): void {
  if (!isCoachmarkActive(state)) {
    hideCoachmark(root);
    return;
  }

  const steps = resolveVisibleSteps(state, root);
  if (steps.length === 0) {
    hideCoachmark(root);
    return;
  }

  const clampedIdx = Math.max(0, Math.min(steps.length - 1, state.coachmarkStep));
  state.coachmarkStep = clampedIdx;
  const active = steps[clampedIdx]!;

  // Ensure target is visible inside any scroll parent before measuring
  active.target.scrollIntoView({ block: 'nearest', inline: 'nearest' });

  const rect = active.target.getBoundingClientRect();
  const pad = active.padding ?? 6;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const spotLeft = Math.max(6, Math.round(rect.left - pad));
  const spotTop = Math.max(6, Math.round(rect.top - pad));
  const spotRight = Math.min(vw - 6, Math.round(rect.right + pad));
  const spotBottom = Math.min(vh - 6, Math.round(rect.bottom + pad));
  const spotWidth = Math.max(24, spotRight - spotLeft);
  const spotHeight = Math.max(24, spotBottom - spotTop);

  const container = ensureCoachmarkContainer();
  const isFirst = clampedIdx === 0;
  const isLast = clampedIdx === steps.length - 1;
  const stageBadge = STAGE_BADGE_LABELS[state.stage];

  const existingSpotlight = container.querySelector<HTMLElement>('.gdt-cm-spotlight');
  const existingCard = container.querySelector<HTMLElement>('.gdt-cm-card');

  const cardInnerHtml = `
    <div class="gdt-cm-head">
      <span class="gdt-cm-badge">${escapeHtml(stageBadge)}</span>
      <span class="gdt-cm-count">${clampedIdx + 1} / ${steps.length}</span>
    </div>
    <h3 class="gdt-cm-title">${escapeHtml(active.title)}</h3>
    <p class="gdt-cm-body">${escapeHtml(active.body)}</p>
    <div class="gdt-cm-foot">
      <div class="gdt-cm-dots" aria-hidden="true">
        ${steps
          .map(
            (_s, i) =>
              `<span class="gdt-cm-dot ${i === clampedIdx ? 'active' : i < clampedIdx ? 'done' : ''}"></span>`
          )
          .join('')}
      </div>
      <div class="gdt-cm-actions">
        ${
          !isFirst
            ? `<button type="button" class="gdt-btn xs" data-cm-prev="1">${icon('chevronLeft', 12)} 이전</button>`
            : ''
        }
        ${
          isLast
            ? `<button type="button" class="gdt-btn primary xs" data-cm-finish="1">${icon('check', 12)} 확인</button>`
            : `<button type="button" class="gdt-btn primary xs" data-cm-next="1">다음 ${icon('chevronRight', 12)}</button>`
        }
      </div>
    </div>
  `;

  if (existingSpotlight && existingCard && !container.hidden) {
    existingSpotlight.style.left = `${spotLeft}px`;
    existingSpotlight.style.top = `${spotTop}px`;
    existingSpotlight.style.width = `${spotWidth}px`;
    existingSpotlight.style.height = `${spotHeight}px`;
    existingCard.innerHTML = cardInnerHtml;
  } else {
    container.innerHTML = `
      <div class="gdt-cm-blocker" aria-hidden="true"></div>
      <div
        class="gdt-cm-spotlight"
        style="left:${spotLeft}px;top:${spotTop}px;width:${spotWidth}px;height:${spotHeight}px;"
        aria-hidden="true"
      ></div>
      <div
        class="gdt-cm-card"
        role="dialog"
        aria-modal="true"
        aria-label="${escapeHtml(stageBadge)} 가이드"
      >
        ${cardInnerHtml}
      </div>
    `;
    container.hidden = false;
  }

  const cardEl = container.querySelector<HTMLElement>('.gdt-cm-card');
  if (cardEl) {
    const cardRect = cardEl.getBoundingClientRect();
    const pos = computeCardPosition(
      { left: spotLeft, top: spotTop, width: spotWidth, height: spotHeight },
      cardRect.width || 320,
      cardRect.height || 160,
      active.preferPlacement
    );
    cardEl.style.left = `${pos.left}px`;
    cardEl.style.top = `${pos.top}px`;
  }
  root.inert = true;
  container.querySelector<HTMLButtonElement>('[data-cm-next], [data-cm-finish]')?.focus({ preventScroll: true });
}

export function bindCoachmarkController(context: StudioContext): void {
  const { root, state, playSfx } = context;
  const container = ensureCoachmarkContainer();

  function finishCurrentStageTour(): void {
    const wasReopened = state.coachmarkForcedOpen;
    state.seenStages = { ...state.seenStages, [state.stage]: true };
    saveSeenStages(state.seenStages);
    state.coachmarkForcedOpen = false;
    state.coachmarkStep = 0;
    playSfx('ui.press');
    hideCoachmark(root);
    const returnSelector = wasReopened
      ? '[data-open-coachmark]'
      : '.gdt-stage-tab.active';
    root.querySelector<HTMLButtonElement>(returnSelector)?.focus({ preventScroll: true });
  }

  container.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement | null;
    const btn = target?.closest<HTMLButtonElement>('button[data-cm-prev], button[data-cm-next], button[data-cm-finish]');
    if (!btn) {
      // Block clicks outside buttons (forced onboarding — backdrop never closes)
      ev.stopPropagation();
      return;
    }

    if (btn.dataset.cmPrev) {
      state.coachmarkStep = Math.max(0, state.coachmarkStep - 1);
      playSfx('ui.tabSwitch');
      syncCoachmarkOverlay(root, state);
      return;
    }

    if (btn.dataset.cmNext) {
      state.coachmarkStep += 1;
      playSfx('ui.tabSwitch');
      syncCoachmarkOverlay(root, state);
      return;
    }

    if (btn.dataset.cmFinish) {
      finishCurrentStageTour();
    }
  });

  window.addEventListener('resize', () => {
    if (isCoachmarkActive(state)) {
      syncCoachmarkOverlay(root, state);
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (container.hidden) return;
    if (ev.key === 'Escape') {
      // Forced onboarding: block Escape from closing or leaking to underlying handlers
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    if (ev.key === 'Tab') {
      const buttons = Array.from(container.querySelectorAll('button'));
      const boundary = ev.shiftKey ? buttons[0] : buttons.at(-1);
      if (document.activeElement === boundary) {
        ev.preventDefault();
        (ev.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
      }
    }
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      ev.preventDefault();
      ev.stopPropagation();
      const selector = ev.key === 'ArrowLeft' ? '[data-cm-prev]' : '[data-cm-next]';
      container.querySelector<HTMLButtonElement>(selector)?.click();
    }
  }, true);
}
