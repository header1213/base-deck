# BaseDeck

카드로 하는 야구 수 싸움 게임. 투수는 구종 카드와 "보이는 출발 칸"으로 공을 숨기고, 타자는 스윙 카드 덱으로 도착 위치를 노려 칩니다.

- 플레이: https://header1213.github.io/base-deck/
- 빌드 도구 없이 정적 파일(HTML·CSS·JS)만으로 동작합니다. `index.html`을 브라우저로 열면 됩니다.

## 폴더 구조

```
index.html          화면 뼈대(마크업)와 CSS/JS 불러오기
css/
  fonts.css         웹폰트(이사만루, G마켓 산스) — fonts/ 폴더의 파일 사용
  base.css          색 변수(라이트 테마), 기본 요소
  ui.css            공통 버튼·카드·표
  layout.css        경기 화면 배치(무대·조작줄·좌우 패널·가로 화면)
  home.css          메인 화면(하단 탭, 덱 구성, 타순, 모달)
  effects.css       공수 교대·득점 연출
  game.css          경기 화면 세부(그리드·손패·HUD·정보줄·연출)
  theme-dark.css    다크 테마(설정에서 전환)
  scale.css         무대 크기에 따른 글자·버튼 비율(--k)
  card.css          선수 카드 모양(카드 폭에 맞춰 비율대로, 1em = 카드 폭의 1/8)
js/                 순서대로 불러오는 일반 스크립트(전역 스코프 공유). 순서를 바꾸지 마세요.
  data.js           구종·투수 템플릿·미션·스윙 카드·추천 덱·타구 판정표(TABLE)
  defense.js        수비 보드(육각), 수비·주루 판정 defend()/runPlay()
  rules.js          경기 진행: 체력·기세·필살기·견제·투구/타격/판정 흐름
  ai.js             AI 투수·타자
  actions.js        act()/applyAct(): 화면 조작과 온라인 상대 행동을 같은 경로로 처리
  scene.js          경기장 SVG: 카메라·구장·선수·타격/수비 장면·수비 연출(playField)
  gl.js             3D 경기장(WebGL, 시험판): scene.js가 기록한 선수·공 위치를 three.js로 그림. 설정 '3D 경기장' 또는 ?gl=1
  vendor/           three.js r159(MIT, three-LICENSE.txt). 3D 경기장을 켤 때만 불러옴
  sound.js          소리: 효과음(파일·합성)·경기 중 배경음, 설정의 효과음/배경음 켜기
  ui-game.js        경기 화면 UI: 그리드·손패·HUD·조작줄·정보 시트·공수교대/득점 연출
  team.js           설정 상태(SET)·가상 선수(PLAYERS)·투수 카드(PCARDS)·타순·덱 저장
  card.js           선수 카드 그리기(batCard: 일러스트 자리·좌/우타 문양·이름 띠·역할군 표시 / pitCard: 투수 카드·좌/우투 문양)
  home.js           메인 화면(상점·덱·플레이·친구/기록·설정 탭)
  net.js            실시간 대전 연결(Claude 안: room, 밖: PeerJS)
  main.js           render() 진입점, 전역 이벤트·제스처, 초기화
audio/              효과음 mp3(CC0). 카드 섞기는 원본 앞 1초만. (경기 중 관중 소음 배경음은 뺐음)
fonts/              이사만루(GongGothic), G마켓 산스 woff
assets/             로고(logo.png)·로딩 화면용 작은 로고(logo-sm.webp)·카드 뒷면용 로고 조각(logo-icon.webp·logo-text.webp, logo.png에서 잘라 냄)·앱 아이콘(icon-1024.png), 원본(logo-src.html), 다시 뽑기(render.py)
docs/
  batter-ideas.md   타자(역할군·특성·필살기) 아이디어 모음 — 기획 메모
  pitcher-ideas.md  투수 시스템 진단(시뮬레이션 숫자)과 개선·발전안 — 기획 메모
tools/
  bump.py           버전(VER)과 index.html ?v= 함께 올리기
  smoke.py          AI와 한 경기 자동 진행 스모크 테스트(playwright)
  sim/outcomes.js   타구 종류별 아웃/단타/2루타/병살 확률 계산(node)
```

## 개발 메모

- 버전 표시는 `js/rules.js`의 `VER` 상수입니다. 바꿀 때마다 `python3 tools/bump.py`로 올려 주세요(index.html의 `?v=` 캐시 무효화도 함께 바뀜).
- 온라인 대전은 같은 시드의 난수(`rnd`)로 두 기기가 같은 결과를 계산합니다. 판정 로직에서는 `Math.random` 대신 `rnd()`를 쓰세요.
- 수비 밸런스를 바꾸면 `node tools/sim/outcomes.js`로 확률표를 확인하세요.
- 변경 후 `python3 tools/smoke.py`로 한 경기가 오류 없이 끝나는지 확인하세요.

## 폰트

- 이사만루(공게임즈 X 폰트릭스), G마켓 산스(G마켓): 상업적 사용·웹 탑재 허용(눈누 표기 기준). 정확한 조건은 각 저작권자 약관을 확인하세요.
