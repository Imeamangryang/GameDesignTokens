# Game Design Tokens

> 게임 개발에 특화된 디자인 토큰과 연출 규약을 축적하고, 다양한 게임 엔진과 AI Agent에서 활용할 수 있도록 제공하는 오픈소스 프로젝트.

- 프로젝트 이름(가칭): Game Design Tokens
- 문서 성격: 초기 기획 및 기술 설계 초안
- 출발점: [ProjectJ 웹 프로토타입](https://github.com/Imeamangryang/ProjectJ/tree/main/web)의 디자인 시스템

---

## 1. 프로젝트 배경

AI를 활용해 게임 UI를 개발하는 과정에서 매번 디자인을 처음부터 생성하는 것보다, 미리 정의된 디자인 토큰과 컴포넌트 규칙을 활용하는 것이 시각적 일관성과 결과물의 품질을 유지하는 데 유리하다는 것을 확인했다.

일반적인 디자인 토큰은 웹이나 애플리케이션에서 사용하는 색상, 여백, 서체, 테두리, 기본적인 인터랙션 등에 집중되어 있다.

반면 게임에서는 UI 자체의 디자인뿐 아니라 게임 상태를 플레이어에게 전달하는 시청각적 연출과 피드백이 중요하다.

예를 들어 아이템 등급은 색상으로만 구분되는 것이 아니라 아이템 공개 모션, 후광, 입자, 사운드, 강조 강도 등으로 표현된다.

체력 감소, 치명타, 스킬 준비 완료, 보스 등장, 레벨업 등 게임에서 반복적으로 등장하는 요소 역시 일관된 표현 규칙을 가질 수 있다.

따라서 기존 디자인 토큰의 개념을 게임 개발에 적합하도록 확장하고, 여러 게임에서 공통적으로 활용할 수 있는 디자인 및 연출 요소를 구조화하여 축적하는 프로젝트를 만들고자 한다.

## 2. 프로젝트 목표

### 2.1 핵심 목표

- 게임에서 공통적으로 사용되는 디자인 및 연출 요소를 최대한 체계적으로 분류하고 토큰화한다.
- 플랫폼에 종속되지 않는 JSON 형식으로 디자인 데이터를 관리한다.
- 동일한 규격을 공유하는 다양한 게임 디자인 테마를 제공한다.
- 웹에서 디자인 토큰, 컴포넌트, 모션, 사운드 및 게임 연출을 직접 시연하고 검수할 수 있도록 한다.
- AI Agent가 필요한 디자인 데이터와 사용 규칙을 가져가 실제 게임 UI 및 연출을 구현할 수 있도록 한다.
- 장기적으로 Godot, Unity, Unreal Engine 등 다양한 게임 엔진에서 동일한 디자인 데이터를 활용할 수 있도록 한다.

### 2.2 프로젝트의 정체성

단순한 UI 템플릿 모음이나 특정 게임 엔진 전용 UI 프레임워크가 아니라, 게임의 표현 방식에 관한 지식을 공유하는 Registry를 지향한다.

게임의 콘텐츠와 로직 자체를 정의하는 것이 아니라, 게임의 콘텐츠와 상태를 플레이어에게 **어떻게 전달하고 표현할 것인가**를 정의한다.

초기에는 게임 UI에 집중하되, 장기적으로 게임 표현 시스템(Game Presentation System)까지 확장할 수 있다.

### 2.3 기존 디자인 시스템과의 차이

| 분류 | 일반적인 디자인 토큰 | 게임 특화 디자인 토큰 |
| --- | --- | --- |
| Color | 배경, 글자, 강조색 | 아이템 등급, 원소, 진영, 상태 이상 |
| Typography | 제목, 본문 | 피해 숫자, 보스 이름, 챕터 타이틀 |
| Shape | 모서리, 테두리 | 절삭 프레임, 장식 문양, 슬롯 형태 |
| Material | 그림자, 투명도 | 금속, 양피지, 유리, 홀로그램, 질감 |
| Motion | 전환 시간, easing | 타격 피드백, 등장, 보상 공개, 반동 |
| Audio | 제한적으로 사용 | 선택, 확정, 경고, 획득 효과음 |
| VFX | 제한적으로 사용 | 후광, 입자, 잔상, 섬광, 빛 쓸기 |
| Camera | 일반적으로 다루지 않음 | 화면 흔들림, 줌, 레터박스 |
| Haptic | 일부 플랫폼에서 사용 | 진동 강도, 지속 시간, 패턴 |
| Interaction | 호버, 선택, 비활성 | 게임패드 포커스, 쿨다운, 잠금, 수령 가능 |
| Feedback | 성공, 실패 | 치명타, 레벨업, 강화 실패, 그로기 |
| Screen Pattern | 폼, 대시보드 | 로비, 인벤토리, 전투 HUD, 보상 화면 |

기존 디자인 시스템에서도 모션이나 사운드를 다룰 수 있으므로 이러한 요소 자체가 새로운 것은 아니다. 차별점은 게임에서 반복되는 표현 상황을 폭넓게 다루고, 이를 테마·플랫폼·AI 사이에서 재사용할 수 있는 형태로 제공하는 데 있다.

---

## 3. 개발 접근 방식

처음부터 모든 게임 장르와 엔진을 지원하는 거대한 프레임워크를 설계하지 않는다.

ProjectJ에서 실제 게임 개발 과정에 필요하여 만들어진 디자인 토큰을 추출하고, 특정 프로젝트나 웹에 종속된 부분을 분리하는 Bottom-up 방식으로 시작한다.

초기 개발의 핵심은 다음 세 가지다.

1. ProjectJ의 기존 디자인 토큰 유형 정리 및 플랫폼 독립적인 JSON 변환
2. 기존 Graphite와 Frost 테마 분리 및 공통 규격 검증
3. 웹 기반 Design Specimen 구축

초기부터 데이터의 플랫폼 독립성은 고려하되, 엔진별 플러그인이나 복잡한 연출 런타임, MCP Server는 필수 개발 대상으로 포함하지 않는다.

실제 활용 사례를 축적하면서 필요한 규격과 기능을 추가한다.

---

## 4. 기존 ProjectJ 디자인 시스템 분석

### 4.1 관련 파일

| 파일 | 역할 |
| --- | --- |
| [web/ui/tokens.js](https://github.com/Imeamangryang/ProjectJ/blob/main/web/ui/tokens.js) | 공통 토큰, 테마별 토큰, 접근성, 음향, 모션 및 보상 규칙 |
| [web/ui/ds.css](https://github.com/Imeamangryang/ProjectJ/blob/main/web/ui/ds.css) | 토큰을 이용하는 UI 컴포넌트와 화면 스타일 |
| [web/README.md](https://github.com/Imeamangryang/ProjectJ/blob/main/web/README.md) | 디자인 시스템과 웹 프로토타입의 통합 방식 |
| `Docs/기획/design/tokens.js` | 웹 사본의 원본으로 명시된 디자인 토큰 파일 |
| `web/tools/sync-design.js` | 디자인 파일 및 목업을 웹 프로젝트에 동기화하는 도구 |

`web/ui/tokens.js`와 `web/ui/ds.css`는 자동 생성 사본이므로 기존 프로젝트의 디자인 원본을 수정해야 하는 경우 원본 파일과 동기화 절차를 확인한다.

새로운 Registry로 데이터를 이전할 때도 원본과 생성 결과물의 관계를 명확히 유지한다.

### 4.2 기존 디자인 시스템의 특징

- 공통 토큰(`shared`)과 테마별 토큰(`variants`)이 분리되어 있다.
- 테마는 동일한 키 이름과 개수를 가지며, 동일한 마크업에 다른 토큰을 적용하는 구조를 사용한다.
- 색상, 간격, 폰트, 기준 해상도, 레이어 등 기본적인 디자인 요소가 정의되어 있다.
- 재질, 모서리 절삭, 표면 패턴, 장식 문양, 커서 및 글자 효과까지 토큰화되어 있다.
- 아이템 등급, 공격, 방어, 회피, 회복, 버프, 디버프 등의 의미색을 관리한다.
- UI 이벤트별 모션과 효과음, 보상 등급별 연출 규칙을 별도로 정의한다.
- UI 배율, 글자 배율, 색각 보정, 모션 및 흔들림 조절을 고려한다.
- 테마 간 토큰 일치 여부, 분류 누락, 음량 위계 등을 검사하는 검증 규칙이 존재한다고 소스 주석에 명시되어 있다.

### 4.3 기존 토큰 유형 인벤토리

| 기존 키 또는 데이터 | 역할 | 범용 분류 |
| --- | --- | --- |
| `n-*` | 무채색 팔레트 | Foundation / Color |
| `c-*` | 배경, 표면, 텍스트, 경계선 등의 역할색 | Foundation / Color Roles |
| `sem-*` | 등급, 전투, 상태, 직업 등 의미색 | Semantic |
| `cvd-*`, `semanticOff` | 색각 보정 및 의미색 비활성 검수 | Accessibility |
| `bg-image`, `scene-image` | 배경 이미지 및 장면 표현 | Appearance / Background |
| `pattern-*` | 표면 패턴, 해치, 비활성 표현 | Appearance / Pattern |
| `mat-*` | 질감, 광택, 베벨, 내부 선 | Appearance / Material |
| `orn-*` | 구분선, 끝 장식, 모서리 장식, 일련번호 | Appearance / Ornament |
| `cur-*` | 선택 커서 형태, 간격, 발광, 움직임 | Interaction / Cursor |
| `fx-*` | 발광, 빛 쓸기, 섬광, 후광 | Effect |
| `tx-*` | 글자 외곽선, 그림자 | Appearance / Text Effect |
| `font-*`, `fw-*`, `track-*`, `case-*` | 서체, 굵기, 자간, 대소문자 | Foundation / Typography |
| `fs-*`, `lh-*` | 글자 크기 및 줄 높이 | Foundation / Typography |
| `sp-*` | 간격 | Foundation / Spacing |
| `h-*`, `hit-*`, `icon-*`, `slot`, `card-*` | 컨트롤, 클릭 영역, 아이콘, 슬롯, 카드 크기 | Foundation / Sizing |
| `cut-*`, `corner-*`, `radius-*` | 모서리 절삭 및 곡률 | Foundation / Shape |
| `bw`, `fr-*`, `glass` | 선, 프레임, 유리 효과 | Appearance / Frame |
| `elev-*`, `press-*` | 깊이 및 눌림 효과 | Appearance / Elevation |
| `knob-*`, `dot-*`, `radio-*`, `tab-*` | 컴포넌트별 형태 | Component |
| `list-*`, `menu-*`, `panel-*` | 목록, 메뉴, 패널 표현 | Component |
| `hud-*` | 전투 HUD, 게이지, 블록 재질 | Component / HUD |
| `dur-*`, `stagger`, `ease-*`, `t-*` | 지속 시간, 보간, 반복, 시차 | Motion |
| `motion-*`, `bump-*`, `shake-*` | 모션 배율, 확대, 흔들림 | Motion / Feedback / Accessibility |
| `z-*` | 레이어 순서 | Foundation / Layer |
| `ref-*`, `safe`, `grid-*`, `chrome-*` | 기준 해상도, 안전 영역, 화면 격자, 고정 영역 | Foundation / Layout |
| `setting-*`, `select-*` | 설정, 드롭다운의 표시 및 동작 규칙 | Component / Interaction |
| `ui-scale`, `text-scale`, `accessibility` | UI 배율 및 접근성 설정 | Accessibility |
| `soundRules`, `soundEvents`, 테마별 `sound` | 음향 채널, 이벤트, 음색, 음량 및 반복 제한 | Audio |
| `motionRules` | 상황별 모션 및 실행 규칙 | Recipe / Guidelines |
| `rewardTiers` | 등급별 보상 공개 연출 | Recipe / Feedback |
| `states` | 상호작용 및 게임 상태 목록 | Interaction |
| `format` | 숫자 표기 규칙 및 함수 | Formatting |
| `roles`, `semRoles`, `categories` | 토큰 설명, 의미, 분류 | Metadata / Documentation |

이 표는 기존 파일에서 확인한 접두어와 주요 구조를 기준으로 정리한 인벤토리다. 전체 키 단위의 기계적 변환 및 검증은 구현 단계에서 진행한다.

### 4.4 기존 테마

#### Graphite Operation

- 차가운 흑연 회색의 작전 단말 콘셉트
- 대각 모서리 절삭, 눈금, 사선 해치, 일련번호 등 기술적인 장식
- 면 반전 선택 상태와 흰색 발광 커서
- 빠르고 딱딱한 모션 (기본 duration 60 / 110 / 180 / 280 / 480ms)
- 짧은 사각파 기반 디지털 음향

#### Frost Veil

- 3D 장면 위에 떠 있는 반투명 유리판 콘셉트
- 작은 둥근 모서리, 얇은 선, 유리 반사 및 부드러운 발광
- 노이즈 질감과 배경 블러
- 부드럽고 상대적으로 느린 모션 (기본 duration 100 / 180 / 280 / 420 / 700ms)
- 사인파, 배음 및 잔향을 이용한 유리 느낌의 음향

두 테마는 외형뿐 아니라 재질, 장식, 모션과 음향에서도 차이를 가지므로 공통 디자인 규격을 검증하기에 적합하다.

---

## 5. 범용 게임 디자인 토큰 분류 체계

다음 분류는 ProjectJ에 이미 존재하는 요소를 우선으로 재구성한 초기 Taxonomy다.

기존에 구현되어 있지 않은 세부 항목은 확장 후보이며, 처음부터 모든 항목에 대한 값을 정의할 필요는 없다.

| 대분류 | 하위 분류 | 주요 요소 |
| --- | --- | --- |
| Foundation | Color | 팔레트, 배경, 표면, 텍스트, 경계, 강조색, 스크림 |
| Foundation | Typography | 제목, 본문, 숫자, 라벨, 굵기, 자간, 줄 높이 |
| Foundation | Spacing / Sizing | 간격, 최소 입력 영역, 아이콘, 카드, 슬롯 크기 |
| Foundation | Shape | 모서리 곡률, 절삭, 개별 모서리 형태 |
| Foundation | Layer / Layout | 화면 레이어, 기준 해상도, 안전 영역, 격자, 배율 |
| Appearance | Material / Texture | 노이즈, 금속, 유리, 종이, 광택, 베벨 |
| Appearance | Pattern | 해치, 스트라이프, 비활성 패턴 |
| Appearance | Frame / Ornament | 프레임, 내부 테두리, 모서리 장식, 구분선, 문양 |
| Appearance | Background / Elevation | 배경, 그림자, 깊이, 반투명 표현 |
| Appearance | Text Effect | 외곽선, 글자 그림자, 발광 |
| Semantic | Rarity | 아이템 및 보상 등급 |
| Semantic | Status / Combat | 위험, 회복, 버프, 디버프, 공격, 방어, 회피 |
| Semantic | Comparison | 증가, 감소, 동일 |
| Semantic | Resource / Affiliation | HP, MP, 재화, 아군, 적군, 중립 등 확장 후보 |
| Interaction | Input States | 기본, 호버, 누름, 선택, 포커스, 비활성 |
| Interaction | Game States | 잠금, 신규, 수령 가능, 진행, 완료, 쿨다운, 준비, 로딩 |
| Interaction | Cursor / Navigation | 포커스 커서, 게임패드 이동, 키 표시, 길게 누르기, 드래그 |
| Component | General UI | 버튼, 패널, 탭, 토글, 체크박스, 라디오, 슬라이더, 드롭다운, 툴팁 |
| Component | Game UI | 아이템 슬롯, 장비 카드, 스킬 슬롯, HP바, 게이지, HUD, 배지 |
| Motion | Timing | duration, easing, stagger, delay, loop, overshoot |
| Motion | Transition | 진입, 퇴장, 페이드, 와이프, 화면 전환 |
| Feedback | Combat | 피해, 치명타, 회복, 방어, 회피, 콤보, 히트스톱, 위험 경고 |
| Feedback | Reward | 보상 공개, 아이템 획득, 레벨업, 랭크 상승, 강화 결과, 업적 |
| Feedback | UI | 알림, 준비 완료, 카운트업, 성공, 실패 |
| Effect | Visual Effects | 발광, 섬광, 후광, 입자, 링, 잔상, 빛 쓸기, 왜곡 |
| Audio | Sound / Cue | 음원, 음색, 이벤트, 음량, 피치, 엔벨로프, 변주, 덕킹 |
| Accessibility | Visual / Motion | UI 배율, 글자 배율, 색각 보정, 모션 감소, 섬광 및 흔들림 조절 |
| Formatting | Numeric / Text | 수치 그룹화, 축약, 소수점, 피해 숫자 표기, 지역화 |
| Future Extension | Camera / Haptic | 줌, 반동, 카메라 흔들림, 레터박스, 진동 패턴 |

### 5.1 공통 규격과 확장 규격

모든 게임이 모든 토큰을 필요로 하는 것은 아니다.

공통 규격은 게임 전반에서 재사용할 수 있는 요소를 정의하고, 장르나 개별 게임에 필요한 요소는 확장 영역에서 정의한다.

예를 들어 RPG에서는 아이템 등급과 장비 슬롯이 필요하지만, 리듬 게임에서는 판정 등급과 콤보 피드백이 더 중요할 수 있다.

### 5.2 디자인 지식의 계층

| 계층 | 역할 | 예시 |
| --- | --- | --- |
| Primitive Token | 디자인의 기본 값 | 색상, 크기, 시간, 보간 곡선, 음량 |
| Semantic Token | 기본 값에 의미 부여 | 위험, 회복, 선택, 아이템 등급 |
| Component Token | 컴포넌트 표현에 필요한 값 | 버튼, 패널, 슬롯, 게이지 |
| Feedback Recipe | 여러 값을 조합한 복합 연출 | 치명타, 보상 공개, 레벨업 |
| Screen Pattern | 컴포넌트의 화면 구성 규약 | 인벤토리, 로비, 전투 HUD, 설정 |

위 계층은 개념적 분류이며, 모든 계층을 초기 버전에 구현할 필요는 없다.

---

## 6. ProjectJ 종속 요소 범용화

| 기존 요소 | 개선 방향 |
| --- | --- |
| `sem-cls-knight`, `sem-cls-mage` 등의 직업 색상 | 게임별로 추가 가능한 클래스 팔레트로 분리 |
| `sem-atk`, `sem-def`, `sem-evd`, `sem-skl` | 전투 행동의 의미와 퍼즐 블록의 외형을 분리 |
| `hud-blk-face`, `hud-blk-rim` | 타일 또는 블록 컴포넌트 프리셋으로 분리 |
| `t-blk-step` | 범용 stagger 값과 퍼즐 낙하 프리셋으로 분리 |
| 고정된 5단계 `rewardTiers` | 등급 및 연출 강도를 게임별로 설정할 수 있도록 분리 |
| `sem-r1` ~ `sem-r6` | 등급 수와 이름을 게임별 의미 체계에서 정의 |
| `ref-w`, `ref-h` | 1280×720은 기본 프리셋으로 유지하되 프로젝트에서 재정의 가능 |
| `z-hud`, `z-modal` | 공통 의미 기반 레이어와 플랫폼별 순서 매핑 분리 |
| `select-search-min`, `select-rows` | 표시 관련 값과 UI 동작 정책을 분리 |
| `format.num()` | 숫자 표기 옵션을 데이터화하고 포매팅 함수는 구현체에 배치 |
| 무채색 UI 및 의미색만 사용한다는 정책 | 공통 필수 규칙이 아닌 Graphite/Frost 계열 디자인 가이드로 유지 |
| `ms()`, `ui()`, `font()`, `ctl()` | 기본 값과 배율 적용 규칙을 분리하고 계산은 Resolver 또는 Adapter가 수행 |
| CSS `var()`, `calc()`, `filter`, `clip-path` | 플랫폼 중립적인 참조 및 구조화된 값으로 변환 |
| SVG 노이즈 생성 함수 | 절차적 질감의 파라미터 또는 공용 에셋 참조로 분리 |
| 테마별 Google Fonts CSS URL | 폰트 패밀리, 에셋 ID, 라이선스와 웹 로딩 정보를 분리 |

범용화 과정에서 기존 요소를 무조건 제거하지 않는다.

공통 규격에 적합하지 않은 요소는 선택적 확장 토큰, 프로젝트별 설정 또는 테마별 규약으로 유지한다.

---

## 7. 데이터 규격

### 7.1 플랫폼 독립적인 JSON

JSON을 모든 디자인 데이터의 단일 원본(Single Source of Truth)으로 사용한다.

JSON으로 작성했다는 사실만으로 플랫폼 독립성이 보장되는 것은 아니다.

CSS 문자열, Unity 전용 에셋 경로, Unreal 전용 클래스 이름 등을 공통 토큰 값으로 사용하는 대신, 표현의 의미와 필요한 파라미터를 구조화한다.

실행 코드 및 플랫폼별 구현 방식은 공통 디자인 데이터에서 분리한다.

### 7.2 DTCG 표준 활용

[Design Tokens Community Group (DTCG)](https://www.designtokens.org/tr/2025.10/format/)의 디자인 토큰 형식을 기본 규격으로 활용하는 방향을 검토한다.

표준 타입으로 표현 가능한 색상, 크기, 시간, 서체, 숫자, 보간 곡선, 그림자, 그라데이션 등은 가능한 한 기존 규격을 재사용한다.

게임 특화 재질, 장식, 음향, 복합 연출은 표준 타입에 억지로 맞추지 않고 별도의 프로젝트 스키마나 확장 데이터로 정의한다.

예시: 기본 모션 토큰 및 참조.

```json
{
    "motion": {
        "duration": {
            "fast": {
                "$type": "duration",
                "$value": {
                    "value": 150,
                    "unit": "ms"
                }
            }
        },
        "easing": {
            "back": {
                "$type": "cubicBezier",
                "$value": [0.2, 1.25, 0.4, 1.0]
            }
        }
    },
    "component": {
        "button": {
            "pressDuration": {
                "$type": "duration",
                "$value": "{motion.duration.fast}"
            }
        }
    }
}
```

### 7.3 CSS 종속 표현의 변환 예시

현재 Graphite 테마의 일부 표현은 CSS에 직접 종속되어 있다.

```javascript
"cur-glow": "drop-shadow(0 0 4px rgba(255,255,255,.55))",
"cur-bob": "1px",
"t-loop-bob": ms(900),
"ease-back": "cubic-bezier(.2,1.25,.4,1)"
```

플랫폼 중립적인 확장 데이터 구조의 예시는 다음과 같다.

```json
{
    "cursor": {
        "glow": {
            "radius": {
                "value": 4,
                "unit": "px"
            },
            "color": "#FFFFFF",
            "opacity": 0.55
        },
        "bob": {
            "amplitude": {
                "value": 1,
                "unit": "px"
            },
            "periodMs": 900
        }
    }
}
```

위 예시는 자체 확장 규격의 개념안이며 DTCG 표준 토큰 문법 자체는 아니다.

웹에서는 CSS나 Canvas로, 게임 엔진에서는 각 엔진의 재질 및 애니메이션 기능으로 해석한다.

### 7.4 데이터 종류 분리

| 데이터 | 역할 | 파일 형식 예시 |
| --- | --- | --- |
| Token | 개별 디자인 값과 참조 | `*.tokens.json` |
| Recipe | 여러 토큰을 조합하는 연출 구성 | `*.recipe.json` |
| Asset Manifest | 이미지, 텍스처, 폰트, 음원 등의 리소스 참조 | `*.assets.json` |
| Theme Manifest | 테마 정보 및 의존성 | `theme.json` |
| Guidelines | 디자인 의도, 사용 규칙, 금지 사항 | Markdown 또는 구조화된 정책 JSON |
| Screen Pattern | 화면 구성과 컴포넌트 관계 | Markdown 또는 별도 JSON 스키마 |

초기에는 Token과 Theme Manifest를 먼저 정의하고, 기존 모션·사운드·보상 규칙은 가능한 한 손실 없이 별도 데이터로 보존한다.

### 7.5 공통 해석 규약

플랫폼 간 일관성을 위해 다음 사항을 문서화해야 한다.

- 크기의 기준 단위, 기준 해상도 및 UI 배율 적용 방식
- 시간 단위 및 애니메이션 시간의 배율 적용 여부
- 좌표계, 회전 방향, 그라데이션의 각도와 위치
- 색 공간, 알파 채널, 투명도와 색상의 합성 방식
- 보간 곡선, 반복, 지연, 모션 감소의 의미
- 레이어의 상대적인 순서와 플랫폼별 매핑
- 토큰 참조, 상속, 재정의, 누락 및 순환 참조 처리 방식
- 에셋 ID, 버전, 라이선스 및 파일 경로 규칙

예를 들어 디자인의 `px`는 기준 해상도에서의 논리적 UI 크기로 해석하고, 실제 디바이스 픽셀로의 변환은 Adapter가 담당하는 방향을 검토한다.

### 7.6 토큰 작성 원칙

- 토큰 이름은 값이 아니라 의미와 사용 목적을 나타낸다.
- 각 토큰은 타입, 값, 단위 및 필요한 경우 설명을 가진다.
- 다른 토큰과 동일한 의미를 갖는 값은 참조를 통해 재사용한다.
- 공통 규격과 프로젝트별 동작 정책을 구분한다.
- 신규 토큰을 추가할 때 실제 사용 사례와 검수 항목을 함께 정의한다.
- 기존 게임의 디자인 의도를 분석하되 원본 아트나 음원을 무단으로 재배포하지 않는다.

---

## 8. 게임 연출 규약 (Feedback Recipe)

### 8.1 토큰과 연출 규약의 차이

| 분류 | 정의 | 예시 |
| --- | --- | --- |
| 게임 로직 | 게임의 상태 및 판정 | 치명타 확률, 실제 피해량 |
| 연출 규약 | 특정 이벤트를 표현하는 방식 | 치명타 발생 시 숫자 확대, 섬광, 효과음 |
| 디자인 토큰 | 연출에 사용하는 개별 값 | 확대 배율 1.4, 섬광 120ms |

토큰은 개별 값을 정의한다.

Recipe는 여러 토큰을 어떠한 순서와 방식으로 조합할지 정의한다.

게임 로직은 각 게임의 책임이며, 디자인 시스템은 발생한 이벤트를 시청각적으로 전달하는 데 집중한다.

### 8.2 치명타 연출 예시

```json
{
    "id": "combat.critical",
    "description": "치명타 발생 시 피드백",
    "trigger": "combat.critical",
    "timeline": [
        {
            "atMs": 0,
            "effect": "floatingText",
            "preset": "combat.critical.text"
        },
        {
            "atMs": 0,
            "effect": "flash",
            "preset": "combat.critical.flash"
        },
        {
            "atMs": 0,
            "effect": "audio",
            "preset": "combat.critical.sound"
        },
        {
            "atMs": 50,
            "effect": "cameraShake",
            "preset": "combat.critical.shake"
        },
        {
            "atMs": 80,
            "effect": "particle",
            "preset": "combat.critical.particle"
        }
    ]
}
```

실제 피해량 및 타격 위치 등은 실행 시 게임에서 전달한다.

JSON에는 특정 언어의 함수나 엔진 전용 실행 코드를 포함하지 않는다.

각 효과의 파라미터, 참조 및 실행 순서의 의미를 표준화해야 하며, 실제 효과 실행은 플랫폼별 구현체가 담당한다.

### 8.3 보상 공개 연출

ProjectJ에서는 이미 아이템 등급별로 예고 시간, 후광, 섬광, 링, 빛 쓸기, 입자, 흔들림과 효과음을 차등 적용하는 규칙이 존재한다.

이를 범용적인 보상 연출 프리셋으로 확장할 수 있다.

```json
{
    "reward": {
        "legendary": {
            "anticipation": {
                "durationMs": 760,
                "shake": 0.8
            },
            "reveal": {
                "durationMs": 450,
                "scale": 1.2,
                "flash": 0.6
            },
            "glow": {
                "intensity": 1.0,
                "colorToken": "semantic.rarity.legendary.color"
            },
            "particle": {
                "count": 16,
                "lifetimeMs": 1200
            },
            "sound": {
                "event": "reward.legendary",
                "volume": 0.92
            }
        }
    }
}
```

위 수치는 개념 설명을 위한 예시이며, 일부 기존 ProjectJ 보상 값과 신규 예시 값이 섞여 있다. 실제 이전 과정에서는 원본 데이터를 기준으로 확인한다.

### 8.4 연출 강도의 위계

게임 내 모든 이벤트가 동일한 강도로 표현되어서는 안 된다.

| 단계 | 예시 | 연출 방향 |
| --- | --- | --- |
| 1. Subtle | 호버, 커서 이동 | 최소한의 모션 및 효과음 |
| 2. Interactive | 버튼 클릭, 탭 변경 | 즉각적인 조작 피드백 |
| 3. Significant | 퀘스트 완료, 아이템 획득 | 명확한 강조 및 알림 |
| 4. Dramatic | 치명타, 레벨업, 보스 등장 | 강한 시청각적 피드백 |
| 5. Climactic | 전설 보상, 보스 격파 | 주요 이벤트에 적합한 복합 연출 |

이 위계는 강제된 단일 수치 체계가 아니라 테마와 게임 상황에 따라 조절 가능한 설계 가이드다.

반복 빈도가 높은 치명타 연출처럼 상황에 따라 강도나 지속 시간을 제한해야 하는 경우를 고려한다.

접근성 설정은 테마나 연출 강도보다 우선적으로 적용할 수 있어야 한다.

---

## 9. 테마 시스템

### 9.1 테마의 역할

테마는 공통된 토큰의 의미와 구조를 유지하면서 디자인 값과 연출 프리셋을 교체한다.

동일한 인벤토리나 전투 HUD 구조에 테마를 교체하는 것만으로 다른 색상, 재질, 장식, 서체, 모션 및 음향을 제공할 수 있도록 한다.

장기적으로는 단순한 값 변경으로 표현하기 어려운 테마별 컴포넌트 변형도 별도의 확장 규격으로 고려한다.

### 9.2 테마의 상속 구조 (확장 방향)

```text
Base
    -> Genre Profile (선택)
        -> Theme
            -> Project Override
```

- Base: 공통 토큰 및 기본값
- Genre Profile: RPG, FPS, 전략, 캐주얼 등 장르별 선택 규격
- Theme: 특정 디자인 스타일과 연출 프리셋
- Project Override: 개별 게임의 재정의

초기에는 Base와 Theme만으로 시작할 수 있다.

Project Override와 장르별 프로필은 실제 사용 요구에 따라 추가한다.

### 9.3 추가 테마 후보

| 테마 | 시각적 특징 | 연출 및 음향 방향 |
| --- | --- | --- |
| Graphite Operation | 절삭 프레임, 무채색, 기술적 장식 | 빠른 모션, 디지털 블립 |
| Frost Veil | 반투명 유리, 얇은 선, 부드러운 발광 | 느리고 부드러운 모션, 유리 음향 |
| Dark Fantasy | 어두운 금속, 고딕 서체, 문양 | 황금빛 입자, 묵직한 금속음 |
| Tactical Sci-Fi | 작전 단말, 홀로그램, 기술적 구조 | 스캔, 글리치, 전자음 |
| Modern JRPG | 캐릭터 중심, 선명한 타이포그래피 | 경쾌한 모션, 명료한 피드백 |
| Cozy Fantasy | 종이, 나무, 부드러운 형태 | 팝업, 별·꽃 입자, 어쿠스틱 음향 |
| Retro Pixel | 픽셀 서체, 계단형 프레임 | 프레임 단위 모션, 픽셀 입자, 칩튠 |
| Eastern Fantasy | 동양적 문양, 수묵 질감 | 붓 터치, 먹 번짐, 테마에 맞는 음향 |

초기에는 이미 존재하는 Graphite와 Frost만 제공한다.

---

## 10. 시스템 아키텍처

장기적으로 Registry를 중심으로 Core, 웹 시연, AI Agent 인터페이스 및 게임 엔진 Adapter를 분리한다.

```mermaid
flowchart TD
    R[Game Design Registry: JSON] --> C[Core / Resolver / Validator]
    C --> W[Web Playground]
    C --> S[Agent Skills / MCP Server]
    C --> A[Platform Adapters]
    A --> WE[Web]
    A --> G[Godot]
    A --> U[Unity]
    A --> UE[Unreal Engine]
    S -. 디자인 규약 기반 구현 .-> A
```

### 10.1 Registry

프로젝트의 핵심 데이터 자산이다.

토큰, 테마, 연출 규약, 에셋 정보, 문서 등을 관리하며 어떤 구현체에도 종속되지 않는다.

### 10.2 Core

장기적으로 다음 공통 기능을 제공한다.

- 테마 및 토큰 탐색
- 스키마 검증
- 참조 해결 및 순환 참조 검사
- 상속 및 재정의 처리
- 필요한 토큰과 의존성 일괄 조회
- 플랫폼별 Export를 위한 정규화

초기에는 단순한 검증 및 참조 해결 스크립트만으로 시작한다.

### 10.3 Web Playground

웹은 공통 디자인 데이터를 시각적으로 확인하기 위한 첫 번째 Reference Implementation이다.

웹에서 만들어진 CSS나 HTML이 다른 엔진의 원본 디자인 규격이 되어서는 안 된다.

### 10.4 AI Agent Interface

Agent Skill은 디자인 시스템을 활용하는 방법을 제공하고, MCP는 필요한 데이터에 접근하는 인터페이스를 제공한다.

두 인터페이스는 별도의 디자인 데이터를 관리하지 않고 같은 Registry를 참조한다.

### 10.5 Engine Adapters

엔진별 기존 UI 및 연출 시스템에 공통 데이터를 연결한다.

독자적인 게임 UI 프레임워크를 모든 엔진에 새롭게 구현하는 방식은 지양한다.

---

## 11. 초기 저장소 구조 및 기술 스택

### 11.1 초기 저장소 구조

```text
GameDesignTokens/
    README.md
    LICENSE

    schema/
        token.schema.json
        theme.schema.json

    tokens/
        foundation.json
        appearance.json
        semantic.json
        interaction.json
        component.json
        motion.json
        effect.json
        feedback.json
        audio.json
        accessibility.json
        formatting.json

    themes/
        graphite/
            theme.json
            tokens.json
        frost/
            theme.json
            tokens.json

    web/
        index.html
        src/
        styles/

    tools/
        validate.js
        resolve.js

    docs/
        token-reference.md
        conventions.md
        migration.md
```

디렉터리 구조는 제안이며, 토큰과 테마 파일의 분할 단위는 데이터 규모에 따라 조정한다.

기존 연출 규약이나 에셋 정보가 필요한 경우 `recipes/`와 `assets/`를 별도로 추가한다.

### 11.2 초기 기술 스택

| 영역 | 초기 선택 |
| --- | --- |
| 데이터 원본 | JSON |
| 토큰 규격 | DTCG 기반 표준 토큰 + 게임 전용 확장 데이터 |
| 데이터 검증 | JSON Schema, Node.js 검증 스크립트 (필요 시 Ajv) |
| 참조 해결 | JavaScript 기반의 경량 Resolver |
| 웹 | HTML, CSS, Vanilla JavaScript |
| 웹 연출 | CSS Animation, Web Animations API, Canvas, 필요한 경우 WebGL |
| 음향 시연 | Web Audio API 또는 음원 재생 |
| 배포 | GitHub Pages |
| 버전 관리 및 검증 자동화 | Git, GitHub Actions |

초기에는 서버, 데이터베이스, React, TypeScript, Monorepo 등을 필수로 도입하지 않는다.

기존 ProjectJ의 웹 구성 및 시연 코드를 재활용할 수 있다면 우선 활용한다.

### 11.3 성장 이후의 구조

프로젝트가 커진 후에는 다음과 같이 확장할 수 있다.

```text
GameDesignTokens/
    registry/
        manifest.json
        schemas/
        base/
        profiles/
        themes/
        recipes/
        assets/
        patterns/

    packages/
        core/
        validator/
        cli/
        web-runtime/
        mcp-server/

    apps/
        playground/

    platforms/
        web/
        godot/
        unity/
        unreal/

    specimens/
        definitions/
        web/
        godot/
        unity/
        unreal/

    skills/
        game-design-tokens/
            SKILL.md
            references/
            scripts/

    tests/
    docs/
    .github/
        workflows/
```

이 단계에서 TypeScript, pnpm Workspaces, Vite, React, Vitest, Playwright, MCP TypeScript SDK 등을 필요에 따라 도입할 수 있다.

---

## 12. 웹 기반 Design Specimen

초기 웹사이트는 완성된 게임 UI 템플릿을 대량 제공하는 것보다 각각의 디자인 토큰이 어떤 표현을 만드는지 확인하는 데 집중한다.

### 12.1 주요 기능

| 기능 | 내용 |
| --- | --- |
| Theme Gallery | 테마 탐색, 선택 및 비교 |
| Token Reference | 카테고리, 토큰 ID, 값, 설명, 참조 및 사용 예시 |
| Design Specimen | 토큰을 적용한 기본 컴포넌트 및 상태 확인 |
| Token Playground | 값을 실시간으로 변경하고 결과 비교 |
| Feedback Lab | 모션, 효과음, 전투 및 보상 연출 시연 |
| Export | 토큰 및 재정의 값을 JSON으로 복사·내보내기 |

### 12.2 초기 검수 항목

- 색상 팔레트 및 역할색
- 타이포그래피, 크기, 글자 외곽선
- 간격과 컴포넌트 크기
- 모서리 절삭, 프레임, 장식, 재질, 표면 패턴
- 버튼, 패널, 탭, 슬롯 및 게이지
- 호버, 누름, 선택, 포커스, 비활성, 잠금 상태
- 게임패드 포커스 이동 및 커서 표현
- 화면 진입, 퇴장, 알림, 반복 모션
- HP 감소, 지연 막대, 회복 및 위험 상태
- 피해 숫자와 치명타
- 등급별 보상 공개 연출
- UI 이벤트별 효과음 및 음량 위계
- UI 배율, 글자 배율, 색각 보정 및 모션 감소

우선 기존 ProjectJ에서 검수할 수 있는 항목부터 가져온다.

### 12.3 화면 구성안

```text
Game Design Tokens
    Theme Selector

    Overview
    Foundation
    Appearance
    Semantic
    Interaction
    Component
    Motion
    Effects & Feedback
    Audio
    Accessibility

    Selected Specimen
        Live Preview
        Token Controls
        Token Description
        JSON Output / Copy
```

예를 들어 Frame Specimen에서는 모서리 절삭, 모서리 곡률, 테두리 두께, 표면 투명도 등을 변경하고 해당 결과와 JSON을 함께 확인할 수 있다.

테마 변경 시 같은 검수 항목이 동일한 토큰 의미를 유지하면서 서로 다른 표현을 보여주어야 한다.

### 12.4 장기적인 검수 방식

웹뿐 아니라 각 게임 엔진에서 동일한 표준 검수 장면을 재현한다.

색상, 타이포그래피, 프레임, 버튼, 게이지 등의 정적 검수와 피해 숫자, 보상 공개, 화면 전환, 사운드 등의 동적 검수를 구분한다.

목표는 서로 다른 렌더러에서 픽셀 단위로 완벽히 동일한 결과를 강제하는 것이 아니라, 의미와 표현 의도를 가능한 범위에서 일관되게 유지하고 차이를 기록하는 것이다.

---

## 13. 게임 엔진 연동

### 13.1 기본 원칙

- 공통 JSON은 특정 게임 엔진에 종속되지 않는다.
- 각 엔진은 자체 Adapter를 통해 공통 디자인 데이터를 해석한다.
- 엔진별 고유 UI, 애니메이션, 재질 및 음향 시스템을 최대한 활용한다.
- 플랫폼별로 지원하지 않는 표현은 대체 규칙을 사용하거나 명시적으로 지원되지 않음을 알린다.
- 모든 엔진에서 동일한 기능이 지원된다고 가정하지 않는다.

### 13.2 엔진별 구현 매핑 방향

| 디자인 요소 | Web | Godot | Unity | Unreal Engine |
| --- | --- | --- | --- | --- |
| 색상, 서체 | CSS Variables | Theme | USS / UI 스타일 | Slate Style |
| 프레임, 테두리 | CSS / 이미지 | StyleBox | USS / Sprite | Slate Brush / UI Material |
| 컴포넌트 | HTML | Control | UXML / Prefab | UMG Widget |
| 디자인 데이터 | JSON | Resource | ScriptableObject | Data Asset |
| 모션 | Web Animations | Tween / AnimationPlayer | UI 애니메이션 / Animator | UMG Animation |
| 재질 | CSS / Shader | ShaderMaterial | Material / Shader | Material |
| 입자 | Canvas / WebGL | GPUParticles | Particle System | Niagara |
| 사운드 | Web Audio | AudioStreamPlayer | AudioSource | Sound Wave / Sound Cue |
| 카메라 | Canvas / Scene Transform | Camera2D / Camera3D | Cinemachine 등 | Camera Shake 등 |
| 입력 및 포커스 | DOM / Gamepad API | Control Focus / Input | Input System / UI Navigation | Common UI / Slate Focus 등 |

위 매핑은 구현 후보이며, 엔진 버전이나 UI 시스템에 따라 달라질 수 있다. 실제 Adapter 호환성이 검증된 상태는 아니다.

### 13.3 엔진 연동의 세 가지 수준

#### Level 1: Data Integration

AI Agent 또는 개발자가 JSON과 디자인 규약을 가져가 엔진에 맞게 직접 구현한다.

별도의 엔진 플러그인 없이 활용 가능하며, 초기 Agent Skill의 목표로 적합하다.

#### Level 2: Native Asset Integration

JSON 데이터를 각 엔진에서 사용하는 네이티브 디자인 에셋으로 변환한다.

- Godot: Theme, Resource 등
- Unity: ScriptableObject, USS 등
- Unreal: Data Asset, Slate Style 등

원본은 계속 JSON으로 유지하고 변환 에셋은 생성 결과물로 관리한다.

#### Level 3: Presentation Runtime

공통 Feedback Recipe를 해석하여 모션, 사운드, VFX, 카메라 및 상호작용을 실행하는 런타임을 엔진별로 제공한다.

필요성이 검증된 이후에 개발한다.

### 13.4 Capability 및 Fallback

배경 블러, 절차적 재질, UI 입자, 진동 등은 엔진이나 대상 플랫폼에 따라 구현 제약이 존재할 수 있다.

장기적으로 Adapter별 지원 기능을 명시하고 지원되지 않는 효과의 대체 표현을 정의한다.

```json
{
    "effect": "backgroundBlur",
    "parameters": {
        "radius": 12
    },
    "fallback": {
        "effect": "backgroundTint",
        "parameters": {
            "color": "#000000",
            "opacity": 0.7
        }
    }
}
```

해당 효과 데이터는 자체 확장 규격의 예시이며 실제 엔진에서의 실행 방식은 별도로 정의해야 한다.

### 13.5 배포 형태 및 검증 순서

| 대상 | 장기 배포 방식 |
| --- | --- |
| Web | npm Package 또는 정적 데이터 |
| Godot | Addon |
| Unity | UPM Package |
| Unreal Engine | Plugin |
| AI Agent | Agent Skill / MCP Server |

웹에서 초기 구현을 검증하고, Unreal Engine 또는 Godot 중 하나에서 소규모 교차 검증을 진행한다.

Unreal은 기존 개발 경험을 활용하기 좋고, Godot은 다른 UI 구조에서 규격의 범용성을 확인하는 데 유용하다. Unity 지원은 이후 확대한다.

수천 개의 토큰이 쌓이기 전에 최소한 하나의 실제 게임 엔진에서 공통 규격의 해석 가능성을 검토하는 것이 좋다.

---

## 14. AI Agent 연동

### 14.1 목표 사용자 경험

개발자는 다음과 같은 요청만으로 원하는 테마와 디자인 규격을 활용할 수 있어야 한다.

> 현재 Godot 프로젝트에 Graphite 테마를 적용하고 인벤토리, 전투 HUD 및 아이템 획득 연출을 구현해 줘.

AI Agent는 프로젝트의 플랫폼과 UI 요구사항을 확인한 뒤 Registry에서 해당 테마 및 기능에 필요한 토큰, 사용 규칙과 에셋을 조회한다.

AI가 임의로 모든 디자인 결정을 내리는 대신 검증된 디자인 데이터를 활용하도록 한다.

### 14.2 Agent Skill

Agent Skill은 AI가 디자인 시스템을 어떻게 탐색하고 활용하는지 안내한다.

초기에는 MCP Server 없이 `SKILL.md`, 토큰 참조 문서, JSON 파일 및 조회 스크립트만 제공해도 충분하다.

예상 작업 흐름:

1. 대상 게임 엔진과 프로젝트 UI 구조를 파악한다.
2. 사용 가능한 테마를 확인한다.
3. 요청 기능에 필요한 토큰, 컴포넌트 및 Recipe를 선택한다.
4. 필요한 데이터와 에셋 참조를 가져온다.
5. 대상 플랫폼에 적합한 UI 및 연출을 구현한다.
6. 토큰의 사용 규약과 접근성, 기존 프로젝트 스타일을 준수하는지 검증한다.

```text
skills/
    game-design-tokens/
        SKILL.md
        references/
            token-index.md
            conventions.md
            platform-guides/
        scripts/
            resolve.js
            get-context.js
```

### 14.3 MCP Server

MCP Server는 Registry 규모가 커진 이후에 탐색과 조회를 효율적으로 제공하기 위한 수단이다.

| 후보 Tool | 역할 |
| --- | --- |
| `list_themes` | 사용 가능한 테마 조회 |
| `search_tokens` | 키워드, 카테고리 및 의미 기반 토큰 검색 |
| `get_tokens` | 필요한 토큰과 참조 값 일괄 조회 |
| `get_recipe` | 특정 연출 규격 조회 |
| `get_component` | 컴포넌트 표현 규약 조회 |
| `get_context` | 요청 기능에 필요한 디자인 데이터 일괄 반환 |
| `export_theme` | 플랫폼별 변환 데이터 제공 |
| `validate_theme` | 테마 및 토큰의 유효성 검증 |

MCP는 새로운 데이터 원본이 아니라 Core 및 Registry에 접근하는 인터페이스로 구성한다.

### 14.4 AI 컨텍스트 비용 관리

토큰이 수천 개 이상 축적되더라도 AI가 모든 디자인 데이터를 한꺼번에 읽지 않도록 한다.

사용할 테마, 기능 및 플랫폼에 맞는 데이터와 필요한 참조 의존성만 조회할 수 있어야 한다.

```json
{
    "theme": "graphite",
    "feature": "combat.critical",
    "platform": "unreal",
    "includeDependencies": true
}
```

위 요청에 대해 필요한 토큰, 해석된 값, Recipe, 에셋 참조, 플랫폼별 구현 가이드만 묶어서 반환하는 방식이다.

점진적인 정보 공개(Progressive Disclosure), 메타데이터 기반 검색, 일괄 조회, 불필요한 중복 설명 제거를 통해 도구 호출 및 컨텍스트 비용을 줄인다.

---

## 15. 디자인 규약 및 검증

디자인 토큰의 값뿐 아니라 어떤 상황에 어떤 표현을 사용하는 것이 적합한지에 대한 규칙을 축적한다.

예시:

- 아이템 등급 색상이 일반 UI 강조색과 혼동되지 않도록 한다.
- 보상 등급 및 중요도에 따라 후광, 입자, 음향, 모션의 강도를 차등 적용한다.
- 포커스와 선택 상태를 구분한다.
- HP의 실제 표시값과 지연 피드백을 구분한다.
- 키보드, 마우스, 게임패드의 입력 경험을 고려한다.
- 밝고 어두운 게임 장면에서도 전투 HUD의 가독성을 유지한다.
- 색상만으로 중요한 정보를 구분하지 않으며, 모션 감소 및 섬광 제한을 고려한다.
- 기존 토큰과 의미가 동일한 값을 불필요하게 중복 정의하지 않는다.
- 특정 테마의 스타일 규칙은 모든 테마에 강제하지 않는다.

### 15.1 데이터 검증

초기 Validator의 목표는 다음과 같다.

- JSON 문법 및 스키마 검증
- 토큰 ID의 중복 검사
- 데이터 타입 및 단위 검사
- 공통 필수 토큰의 누락 여부 검사
- 참조 대상의 존재 및 순환 참조 검사
- 동일 프로필을 공유하는 테마의 필수 구조 일치 여부 검사
- 토큰 설명과 분류의 누락 여부 확인
- 숫자 범위 및 에셋 참조 유효성 검사

향후에는 모션 및 음향의 위계, 접근성 규칙, 플랫폼 지원 여부, 웹 시각 회귀 테스트를 추가할 수 있다.

### 15.2 신규 토큰 추가 기준

신규 디자인 요소를 발견했을 때 다음 기준을 적용한다.

1. 다른 게임에서도 사용할 수 있는가?
2. 다른 게임 엔진에서도 의미를 해석할 수 있는가?
3. 의미와 실제 구현이 분리되어 있는가?
4. AI가 이름과 설명만으로 용도를 파악할 수 있는가?
5. 웹에서 실제 효과를 시연하고 검수할 수 있는가?

단순히 토큰의 개수를 늘리는 것이 아니라, 더 많은 디자인 및 연출 상황을 명확하게 해결할 수 있도록 발전시킨다.

---

## 16. 개발 로드맵

### Phase 1. ProjectJ 디자인 시스템 추출 (초기 MVP)

- 원본 디자인 토큰과 현재 웹 사본의 관계 확인
- 기존 토큰 전체 목록과 사용 위치 조사
- 기존 토큰의 의미, 단위, 타입 및 분류 정리
- 공통 요소와 프로젝트 전용 요소 구분
- CSS 종속 표현의 구조화된 JSON 변환
- 기존 키와 신규 토큰 ID 사이의 매핑 문서 작성
- 기존 `soundRules`, `soundEvents`, `motionRules`, `rewardTiers`, `states`, `format` 데이터의 보존 및 분리

결과물: 초기 토큰 인벤토리, 분류 체계, 공통 JSON, 이전 규칙 문서.

### Phase 2. Graphite / Frost 테마 및 검증기

- 공통값과 테마별값 분리
- 두 테마의 JSON 변환
- 토큰 참조 해결 및 필수 구조 검증
- JSON Schema와 경량 Validator 구축
- 기존 웹 디자인과 비교하여 의도하지 않은 손실 확인

결과물: 동일한 공통 규격을 사용하는 두 개의 테마.

### Phase 3. Web Design Specimen

- 기존 시연 코드 및 컴포넌트 재활용
- 테마 전환
- 토큰 카테고리별 검수 화면
- 모션, 전투 피드백, 보상 및 음향 시연
- 토큰 값 및 JSON 출력 확인
- GitHub Pages 배포

결과물: 독립적으로 접근 가능한 웹 갤러리 및 검수 환경.

### Phase 4. 공통 토큰 확장 및 Agent Skill

- 다른 게임의 UI와 연출 사례 분석
- 기존 규격으로 표현하기 어려운 요소 식별 및 토큰 추가
- 신규 테마 및 프리셋 제작
- Agent Skill 및 기능별 데이터 조회 스크립트 제공
- AI를 이용한 실제 UI 구현 실험

결과물: 확장 가능한 Registry와 AI 사용 사례.

### Phase 5. 게임 엔진 교차 검증

- Unreal Engine 또는 Godot을 이용한 소규모 적용
- 동일한 디자인 검수 장면 비교
- 공통 데이터의 단위, 재질 및 연출 표현 제약 검증
- 필요 시 네이티브 에셋 Exporter 개발
- 이후 Unity 등으로 확장

결과물: 실제 게임 엔진 적용 사례와 수정된 공통 규격.

### Phase 6. MCP 및 생태계 확장

- 규모에 맞는 검색 및 일괄 조회 기능 구현
- MCP Server 제공
- 플랫폼별 Adapter 및 런타임의 점진적인 개발
- 커뮤니티 테마 및 토큰 기여 가이드 마련
- 버전 정책, 호환성 및 배포 규칙 정립

결과물: 다양한 플랫폼과 AI Agent가 활용할 수 있는 오픈소스 Registry.

### 초기 MVP 완료 기준

- ProjectJ의 기존 토큰 유형이 문서화되어 있다.
- 핵심 공통 토큰과 프로젝트 전용 요소가 분리되어 있다.
- Graphite와 Frost 테마를 플랫폼 독립적인 JSON으로 읽을 수 있다.
- 기본 토큰 참조 및 필수 항목 검증이 가능하다.
- 동일한 웹 Specimen에서 두 테마를 교체하여 확인할 수 있다.
- 주요 기존 표현의 누락이나 미지원 항목이 문서화되어 있다.
- 웹에서 사용하는 CSS와 실행 코드가 공통 데이터 원본과 분리되어 있다.

초기 MVP에는 MCP, 엔진 플러그인, 신규 테마 다수 제작, 완전한 연출 런타임을 포함하지 않는다.

---

## 17. 지속적인 발전 방식

다양한 게임의 UI와 연출을 연구하여 기존 분류 체계에 표현할 수 없는 요소를 발견하고, 이를 토큰 및 디자인 규약으로 축적한다.

```mermaid
flowchart LR
    A[게임 UI 및 연출 분석] --> B[공통 표현 요소 발견]
    B --> C[토큰 및 규약 정의]
    C --> D[테마 적용]
    D --> E[웹 검수 및 게임 적용]
    E --> F[AI 활용 및 평가]
    F --> A
```

이러한 반복 활동을 통해 다음과 같은 결과물을 지속적으로 만들 수 있다.

- 게임 UI 디자인 및 연출 분석 문서
- 신규 토큰, 프리셋 및 테마
- 웹 인터랙티브 시연
- 게임 엔진별 적용 사례
- 기술 블로그 및 개발 기록
- AI Agent의 디자인 시스템 활용 실험
- 오픈소스 기여 및 포트폴리오

AI 활용 효과는 디자인 시스템 제공 여부에 따른 UI 일관성, 토큰 규칙 준수율, 작업 시간, 수정 횟수, AI 토큰 사용량 등을 비교하여 평가할 수 있다.

이러한 지표는 실제 실험을 통해 측정하며 검증되지 않은 성과를 가정하지 않는다.

---

## 18. 참고 프로젝트 및 규격

| 자료 | 참고할 부분 |
| --- | --- |
| [ProjectJ](https://github.com/Imeamangryang/ProjectJ/tree/main/web) | 현재 디자인 토큰 및 게임 UI 구현의 출발점 |
| [DTCG Format](https://www.designtokens.org/tr/2025.10/format/) | 플랫폼 독립적인 디자인 토큰 타입 및 참조 규격 |
| [Style Dictionary](https://styledictionary.com/) | 디자인 토큰의 플랫폼별 변환 방식 |
| [shadcn Registry](https://ui.shadcn.com/docs/registry) | 디자인 리소스의 탐색 및 배포 방식 |
| [Storybook](https://storybook.js.org/) | 컴포넌트의 독립적인 시연 및 검수 |
| [Agent Skills](https://agentskills.io/) | AI Agent용 사용 규칙 및 리소스 패키징 |
| [Model Context Protocol](https://modelcontextprotocol.io/) | 구조화된 데이터 접근 인터페이스 |
| [Godot Documentation](https://docs.godotengine.org/) | Theme, Control, StyleBox 등 네이티브 UI 체계 |
| [Unity Documentation](https://docs.unity3d.com/) | UI Toolkit, UXML, USS 등 UI 체계 |
| [Unreal Engine Documentation](https://dev.epicgames.com/documentation/en-us/unreal-engine/) | UMG, Slate, Common UI 등 UI 체계 |

외부 자료는 기술 방향을 검토하기 위한 참고 링크다. 각 규격의 정확한 적용 범위와 엔진 API 호환성은 실제 구현 시 확인한다.

---

## 19. 미결정 사항 및 설계상의 주의점

| 항목 | 현재 방향 / 검토 사항 |
| --- | --- |
| 프로젝트 이름 | Game Design Tokens를 가칭으로 사용. Game UI Registry, Game UI Atlas, Game Presentation System 등의 대안 존재 |
| 표준 적용 범위 | DTCG 표준 타입과 자체 게임 전용 확장 규격의 경계 확정 필요 |
| 토큰 네이밍 | 기존 접두어에서 계층적 ID로 매핑하는 규칙 확정 필요 |
| 단위와 배율 | 기준 해상도, 논리적 픽셀, 색 공간 및 플랫폼별 변환 규칙 검증 필요 |
| 테마 호환성 | 공통 필수 토큰과 선택적 확장 토큰을 구분할 기준 필요 |
| 복합 연출 | Recipe를 데이터로만 제공할지, 런타임까지 지원할지는 이후 결정 |
| 에셋 | 공용 에셋의 형식, 라이선스, 저작권, 배포 범위 확인 필요 |
| 라이선스 | 공개 저장소의 코드와 데이터 및 에셋의 라이선스 정책 결정 필요 |
| 엔진 지원 | 엔진별 UI 구현과 표현의 차이, Fallback 및 지원 수준 검증 필요 |
| 구현체 | 웹은 경량 Vanilla JavaScript로 시작하고 필요할 때 확장 |
| Agent 연동 | Skill 우선, MCP는 데이터 규모와 실제 조회 요구에 따라 도입 |

문서에서 제시한 JSON, 저장소 구조, 분류 체계 및 로드맵은 설계 초안이다. 현재 ProjectJ 코드를 변경하거나 별도 Registry를 구현한 상태는 아니며, 기존 파일의 전체 토큰을 자동 변환하거나 엔진 호환성을 테스트한 결과도 아니다.

---

## 20. 정리

이 프로젝트의 핵심은 게임의 디자인과 연출에 대한 노하우를 플랫폼과 AI Agent가 공유할 수 있는 형태로 축적하는 것이다.

이를 위해 세 가지 자산을 중심으로 발전한다.

- **Registry:** 디자인 토큰, 테마, 연출 규약, 디자인 지식의 단일 원본
- **Playground:** 인간이 디자인을 직접 확인하고 검수할 수 있는 환경
- **Agent Interface:** AI가 필요한 디자인 지식을 효율적으로 조회하고 활용하는 환경

당장은 새로운 프레임워크를 만드는 것이 아니라, ProjectJ에서 이미 만들어진 디자인 시스템을 독립적인 프로젝트로 분리하는 작업부터 시작한다.

기존 토큰을 다듬고 JSON으로 변환하며 Graphite와 Frost 테마를 동일한 규격으로 표현할 수 있는지 검증한다.

그 기반 위에서 게임 공통 표현 요소의 범위를 넓히고 AI Agent와 다양한 게임 엔진으로 점진적으로 확장한다.
