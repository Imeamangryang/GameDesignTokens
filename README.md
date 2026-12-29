# Game Design Tokens (`gdt`)

> 전 장르 게임의 디자인 토큰(**OKLCH 지각 색채**, 조형 실루엣/장식 프레임, 해석적 스프링 물리, 픽셀 스텝 양자화 `motion.stepped`, `Trauma^2` 카메라 흔들림, **3-Layer 절차적 신스 사운드**)과 상황별 다층 연출 규약(**Game Juice**)을 결합하여, **AI와의 대화(CLI · 채팅 앱)**와 **데스크탑 프로그램** 어디서든 **시안 → 토큰과 부품 → 화면 고르기 → 화면 목업 → 시공간 피드백 → 엔진 중립 구현 가이드**까지 완결하는 오픈소스 시스템.

> **범위**: GDT는 목업을 만들고, 그 목업을 다른 사람·다른 엔진에서 다시 만들 수 있게 **구현 가이드**로 내보내는 데까지 책임집니다. 엔진별 위젯·레이아웃을 생성하는 **엔진 어댑터는 만들지 않습니다.** `exports/`의 CSS·C++·GDScript·USS 파일은 토큰 값을 옮겨 적기 쉽게 만든 **참고 파일**입니다.

---

## 핵심 구성 (Registry & Studio Capabilities)

- **12종 아키타입 테마 × 7종 장르 블루프린트 × 6축 39개 프리셋**: `graphite`, `frost`, `ticket`, `iron-gothic`, `pop-arcade`, `celestial-ink`, `retro-pixel`, `cyber-chrome`, `royal-parchment`, `candy-casual`, `survival-industrial`, `minimal-nordic` 및 4라운드 시각+사운드 **A/B 블라인드 취향 매치 위저드**, 6축 조화도 자동 교정(Auto-Fix), 개별 토큰(`OKLCH` · `Spring`) 정밀 오버라이드 지원.
- **9종 게임 네이티브 화면 목업 & 실시간 플로우 그래프**: `ArcFan` 카드 핸드, `RadialWheel` 퀵휠, `NodeGraph` 성좌 스킬트리, `PerspectiveTilt` 커맨드 메뉴, `AnchorSockets` 장비창 및 `WASD` 포커스 내비게이션, 월드 배경 명도/혼잡도(Clutter) 실시간 테스트, `screens/` 화면과 `gdt-workspace/` 커스텀 위젯·연출 핫리로드.
- **시공간 피드백 v3 (`Spatiotemporal Feedback`)**: 연출 도중 `Space` / `F` / `Alt+Click` 즉시 프리즈 → `-250ms` 피크 역감기 · `±16.7ms` 프레임 스텝 → `[t0..t1]` 구간 루프 및 캔버스 크롭 스냅샷 첨부 → `[B]` 키 **Before/After 실시간 구간 비교 검수 루프** 및 승인/재요청 워크플로우.
- **용도별 모션 클립 & 상황 레시피**: 등장·퇴장·강조·반복·장면 전환 클립 24종(`motion.clip.*`)과 레시피 20종. 클립은 여러 화면이 함께 쓰는 동작 하나이고, 레시피는 클립에 효과와 소리를 묶습니다. 값은 토큰, 구조는 정의이고 정의는 토큰을 참조하므로 테마를 바꾸면 속도와 느낌이 함께 바뀝니다. ([목록](skills/game-design-tokens/references/token-taxonomy.md))
- **컴포넌트 스타일 (`component.*`)**: 버튼·카드·슬롯·탭·토글·슬라이더가 평소·선택·호버·포커스·누름·비활성에서 어떤 토큰을 쓰는지 정의합니다. 목업 렌더러와 구현 가이드의 상태표가 같은 데이터를 읽습니다.
- **엔진 중립 구현 가이드 (`@gdt/handoff`, `design-handoff/guide/`)**: 화면마다 구조(좌표가 아닌 크기 분배 규칙)·역할별 토큰·상태·**행동표(입력 → 조건 → 결과 → 소리·알림 → 포커스)**·4대 확인(호버/포커스 분리, 연속 변경/확정, 비활성 탐색, 포커스 복귀)·브라우저가 대신 하던 컨트롤 동작·글자 넘침 정책과 최악의 견본·연출 타임라인·엔진에서 달라지기 쉬운 지점·**검수 판정표**를 정리합니다.
- **토큰 성숙도 감사 (`gdt audit`)**: 참조 방향(comp → sys → ref), 값 이름 토큰(`size-46q`), 화면의 원시값 직접 참조, 미사용·화면 전용 커스텀 토큰, 행동 계약·넘침 정책 적용률, 자유 목업 색 리터럴을 기준표로 판정해 `mature / developing / immature` 등급을 냅니다.
- **토큰 값 참고 파일**: `Web CSS`(목업 렌더러도 사용), `C++`, `GDScript`, `USS` 문법으로 토큰 값만 출력합니다. 엔진 연동 코드가 아닙니다.

---

## 빠른 실행 (Quick Start — LLM API 키 불필요)

```bash
# 의존성 설치 및 전체 패키지 빌드
npm install
npm run build

# 1) 웹 스튜디오 실행 (screens/, gdt.project.json, ui-feedback.json, gdt-workspace/ 실시간 양방향 동기화)
npm run dev

# 2) 네이티브 데스크탑 앱(Electron) 즉시 실행 및 독립 .exe 생성
npm run desktop
npm run build:exe

# 3) 전체 레지스트리 가드레일 자동 검증 및 단위/통합 테스트
npm run validate:registry
npm test
```

---

## 만드는 순서

AI에게 "○○ 게임 UI 만들어줘"라고 말하면 시작합니다. CLI, 채팅 앱, 데스크탑 프로그램 모두 순서가 같습니다.

1. **시안**: AI가 만든 시안 4개가 페이지에 나옵니다. 마음에 들 때까지 의견을 주고 다시 받을 수 있습니다.
2. **토큰과 부품**: 시안을 고르면 그 모습대로 디자인 토큰과 버튼·카드 같은 부품을 만듭니다.
3. **화면 고르기**: 게임에 필요한 화면을 고릅니다.
4. **화면 목업**: 고른 화면을 하나씩 HTML로 만들고 페이지에서 바로 봅니다. 고칠 점도 여기서 남깁니다.

페이지에서 버튼을 눌러도 되고, 대화창에 "2번으로 해줘", "인벤토리랑 상점 만들어줘"처럼 말해도 됩니다. CLI와 채팅 앱에서는 데스크탑 프로그램과 같은 페이지가 브라우저에 열리고, **지금 대화 중인 AI**가 작업을 합니다. 별도의 API 키는 필요 없습니다. 페이지에서 버튼을 눌렀는데 반응이 없으면 대화창에 "계속"이라고 입력해 주세요.

대화 중인 AI는 [Skill](skills/game-design-tokens/SKILL.md)을 읽고 아래 명령을 대신 실행합니다. 직접 입력할 필요는 없습니다.

```bash
npm run gdt -- --workspace <작업 폴더> drafts "<게임 설명>"   # 1. 시안
npm run gdt -- --workspace <작업 폴더> pick 2                # 2. 시안 확정, 토큰과 부품
npm run gdt -- --workspace <작업 폴더> screens <id> --make    # 3~4. 화면 고르고 만들기
npm run gdt -- --workspace <작업 폴더> done <id> ...         # 받은 일을 마치고 다음 일 받기
npm run gdt -- --workspace <작업 폴더> next                  # 페이지에서 누른 일 기다리기
npm run gdt -- --workspace <작업 폴더> studio                # 작업 페이지만 열기
```

---

## 화면은 HTML 파일 하나입니다

화면마다 `screens/<id>.html` 파일이 하나씩 있고, 이 파일이 그 화면의 유일한 원본입니다. 더블클릭하면 바로 열리고, 아래 방법이 모두 같은 파일을 고칩니다.

| 방법 | 작업 방식 |
|---|---|
| 작업 페이지 · 데스크탑 프로그램 | 화면을 보면서 고치고 피드백을 남깁니다. |
| 파일을 직접 고치기 | AI나 사람이 `screens/<id>.html`을 직접 고치고 `gdt html`로 확인합니다. 열려 있는 페이지에도 반영됩니다. |
| 폴더에 접근할 수 없는 채팅 앱 | HTML을 첨부하고, 돌려받은 파일을 `screens/`에 다시 저장합니다. |

페이지에서 고치는 동안 다른 도구가 같은 화면을 바꿨다면 페이지의 나중 저장은 반영하지 않고 `gdt-workspace/screen-conflicts/`에 남겨 둡니다. 파일을 직접 덮어쓸 때는 이 확인이 없으니, 저장하기 전에 최신 파일인지 확인하세요.

저장소에서 `npm run build:skill`을 실행하면 `exports/game-design-tokens/`에 독립 Skill이 생성됩니다. 배포받은 사람은 폴더 전체를 보관하고 Node.js 20 이상으로 `scripts/gdt.mjs`를 실행합니다.

```bash
# 계획한 화면의 시작 파일 만들기. 이미 있으면 경로와 검사 결과를 출력
npm run gdt -- --workspace <작업 폴더> screen <id>
# 모든 화면의 토큰을 갱신하고 검사하기. 오류가 있으면 종료 코드 1
npm run gdt -- --workspace <작업 폴더> html
# 이미지와 소리까지 담은 공유용 파일 하나 만들기 (mockups/share/<id>.html)
npm run gdt -- --workspace <작업 폴더> share <id>
```

작업을 옮길 때는 `screens/`, `gdt.project.json`, `ui-feedback.json`, `gdt-workspace/`를 함께 옮기세요. 예전 형식인 `gdt-workspace/screens/<id>.json`은 `gdt html`이 자동으로 변환하고, 원본은 `gdt-workspace/screen-history/legacy/`에 보관합니다. 예전 버전이 `mockups/`에 만들던 검토 페이지는 더 이상 쓰지 않으니 지워도 됩니다. [파일 구조와 명령](skills/game-design-tokens/references/portable.md)

다른 엔진으로 옮길 때도 화면 HTML이 기준입니다. 구현 가이드는 이 파일을 가리키며, 추측한 내용을 적지 않습니다.

## 그 밖의 CLI 명령

```bash
# 시안 대신 준비된 테마 × 장르 블루프린트로 시작하기 (자연어로 추천받아 적용)
npm run gdt -- recommend "스팀덱용 경쾌한 팝 아케이드 카드 덱빌딩 로그라이크" --apply

# 5대 감성 매크로(Vibe Macros) 및 개별 토큰 정밀 오버라이드
npm run gdt -- tweak --juice 0.78 --sharpness 0.62 --warmth 0.40
npm run gdt -- set-token color.accent.primary '{"l":0.76,"c":0.18,"h":55}'

# 커스텀 게임 위젯/연출 추가 (하드코딩 금지 등 가드레일 검증 후 gdt-workspace/ 저장)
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
- **MCP Server (stdio, No API Key)**: `node packages/mcp/dist/portable.mjs --workspace <작업 폴더>`. 명령을 실행할 수 없는 채팅 앱도 이 서버를 연결하면 같은 순서로 작업합니다.
- **상세 기획 · 아키텍처 · 컨벤션**: [`docs/GameDesignTokens.md`](docs/GameDesignTokens.md) · [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`docs/conventions.md`](docs/conventions.md)

---

## 기여 & 라이선스

- 기여는 Pull Request로 받습니다. 절차와 확인 항목은 [`CONTRIBUTING.md`](CONTRIBUTING.md)를 봐 주세요.
- [MIT License](LICENSE)
