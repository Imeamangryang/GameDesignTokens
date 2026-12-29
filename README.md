# Game Design Tokens (`gdt`)

> 전 장르 게임의 디자인 토큰(**OKLCH 지각 색채**, 조형 실루엣/장식 프레임, 해석적 스프링 물리, 픽셀 스텝 양자화 `motion.stepped`, `Trauma^2` 카메라 흔들림, **3-Layer 절차적 신스 사운드**)과 상황별 다층 연출 규약(**Game Juice**)을 결합하여, **웹/데스크탑 스튜디오**와 **AI 에이전트(CLI · Skill · MCP)** 양쪽에서 **취향 탐색 → 게임 네이티브 화면 목업 → 시공간 피드백 → 엔진 중립 구현 가이드**까지 완결하는 오픈소스 시스템.

> **범위**: GDT는 목업을 만들고, 그 목업을 다른 사람·다른 엔진에서 다시 만들 수 있게 **구현 가이드**로 내보내는 데까지 책임집니다. 엔진별 위젯·레이아웃을 생성하는 **엔진 어댑터는 만들지 않습니다.** `exports/`의 CSS·C++·GDScript·USS 파일은 토큰 값을 옮겨 적기 쉽게 만든 **참고 파일**입니다.

---

## 핵심 구성 (Registry & Studio Capabilities)

- **7종 아키타입 테마 × 7종 장르 블루프린트 × 6축 37개 프리셋**: `graphite`, `frost`, `ticket`, `iron-gothic`, `pop-arcade`, `celestial-ink`, `retro-pixel` 및 4라운드 시각+사운드 **A/B 블라인드 취향 매치 위저드**, 6축 조화도 자동 교정(Auto-Fix), 개별 토큰(`OKLCH` · `Spring`) 정밀 오버라이드 지원.
- **9종 게임 네이티브 화면 목업 & 실시간 플로우 그래프**: `ArcFan` 카드 핸드, `RadialWheel` 퀵휠, `NodeGraph` 성좌 스킬트리, `PerspectiveTilt` 커맨드 메뉴, `AnchorSockets` 장비창 및 `WASD` 포커스 내비게이션, 월드 배경 명도/혼잡도(Clutter) 실시간 테스트, `gdt-workspace/` 커스텀 위젯·화면·연출 핫리로드.
- **시공간 피드백 v3 (`Spatiotemporal Feedback`)**: 연출 도중 `Space` / `F` / `Alt+Click` 즉시 프리즈 → `-250ms` 피크 역감기 · `±16.7ms` 프레임 스텝 → `[t0..t1]` 구간 루프 및 캔버스 크롭 스냅샷 첨부 → `[B]` 키 **Before/After 실시간 구간 비교 검수 루프** 및 승인/재요청 워크플로우.
- **엔진 중립 구현 가이드 (`@gdt/handoff`, `design-handoff/guide/`)**: 화면마다 구조(좌표가 아닌 크기 분배 규칙)·역할별 토큰·상태·**행동표(입력 → 조건 → 결과 → 소리·알림 → 포커스)**·4대 확인(호버/포커스 분리, 연속 변경/확정, 비활성 탐색, 포커스 복귀)·브라우저가 대신 하던 컨트롤 동작·글자 넘침 정책과 최악의 견본·연출 타임라인·엔진에서 달라지기 쉬운 지점·**검수 판정표**를 정리합니다.
- **토큰 성숙도 감사 (`gdt audit`)**: 참조 방향(comp → sys → ref), 값 이름 토큰(`size-46q`), 화면의 원시값 직접 참조, 미사용·화면 전용 커스텀 토큰, 행동 계약·넘침 정책 적용률, 자유 목업 색 리터럴을 기준표로 판정해 `mature / developing / immature` 등급을 냅니다.
- **토큰 값 참고 파일**: `Web CSS`(목업 렌더러도 사용), `C++`, `GDScript`, `USS` 문법으로 토큰 값만 출력합니다. 엔진 연동 코드가 아닙니다.

---

## 빠른 실행 (Quick Start — LLM API 키 불필요)

```bash
# 의존성 설치 및 전체 패키지 빌드
npm install
npm run build

# 1) 웹 스튜디오 실행 (gdt.project.json, ui-feedback.json, gdt-workspace/ 실시간 양방향 동기화)
npm run dev

# 2) 네이티브 데스크탑 앱(Electron) 즉시 실행 및 독립 .exe 생성
npm run desktop
npm run build:exe

# 3) 전체 레지스트리 가드레일 자동 검증 및 단위/통합 테스트
npm run validate:registry
npm test
```

---

## AI 에이전트 & CLI 워크플로우 (GUI 없이 100% 제어)

```bash
# 자연어 프롬프트 기반 아키타입 테마 × 장르 블루프린트 추천 및 적용
npm run gdt -- recommend "스팀덱용 경쾌한 팝 아케이드 카드 덱빌딩 로그라이크" --apply

# 5대 감성 매크로(Vibe Macros) 및 개별 토큰 정밀 오버라이드
npm run gdt -- tweak --juice 0.78 --sharpness 0.62 --warmth 0.40
npm run gdt -- set-token color.accent.primary '{"l":0.76,"c":0.18,"h":55}'

# 커스텀 게임 위젯/화면/연출 추가 (하드코딩 금지·행동 계약 등 가드레일 검증 후 gdt-workspace/ 저장)
npm run gdt -- add-compound gdt-workspace/compounds/BossEnrageBanner.json

# 시공간 피드백 확인 및 수정 완료 후 검수 대기(needs_review) 전환
npm run gdt -- feedback prompt
npm run gdt -- feedback review --id fb_001_xxxx --summary "크리티컬 히트스톱 후 흔들림 감쇠 조정"

# 토큰 성숙도 감사 (기준표 + 등급)
npm run gdt -- audit

# 구현 가이드가 들어 있는 핸드오프 번들(design-handoff/guide/) 생성
npm run gdt -- handoff --out design-handoff

# (선택) 토큰 값 참고 파일만 따로 출력 — 엔진 어댑터가 아님
npm run gdt -- export --target web-css --out exports
```

- **Agent Skill & References**: [`skills/game-design-tokens/SKILL.md`](skills/game-design-tokens/SKILL.md)
- **JSON Schemas (Draft 2020-12)**: [`registry/schemas/`](registry/schemas/)
- **MCP Server (stdio, 14 Tools, No API Key)**: `node packages/mcp/dist/server.js`
- **상세 기획 · 아키텍처 · 컨벤션**: [`docs/GameDesignTokens.md`](docs/GameDesignTokens.md) · [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`docs/conventions.md`](docs/conventions.md)

---

## 기여 & 라이선스

- 기여는 Pull Request로 받습니다. 절차와 확인 항목은 [`CONTRIBUTING.md`](CONTRIBUTING.md)를 봐 주세요.
- [MIT License](LICENSE)
