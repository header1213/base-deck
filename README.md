# BaseDeck

카드로 하는 야구 수 싸움 게임. 투수는 구종 카드와 "보이는 출발 칸"으로 공을 숨기고, 타자는 스윙 카드 덱으로 도착 위치를 노려 칩니다.

- 플레이: https://header1213.github.io/base-deck/
- 빌드 도구 없이 정적 파일만으로 동작합니다. 화면은 캔버스 하나에 **WebGL 2D**로 모두 직접 그립니다(HTML·CSS UI 없음, 외부 라이브러리 없음).
- 내 컴퓨터에서 볼 때는 `python3 -m http.server`로 열어 주세요(파일로 바로 열면 로고 그림이 빠집니다).

## 폴더 구조

```
index.html          캔버스 하나와 로딩 화면, 규칙 글(<template>), 스크립트 불러오기
js/                 순서대로 불러오는 일반 스크립트(전역 스코프 공유). 순서를 바꾸지 마세요.
  ── 규칙(화면을 모름)
  theme.js          화면 테마(라이트·다크·실시간·적응형)와 일출·일몰 계산. <head>에서 가장 먼저 불러옴
  data.js           구종·투수 템플릿·미션·스윙 카드·추천 덱·타구 판정표(TABLE)
  defense.js        수비 보드(육각), 수비·주루 판정 defend()/runPlay()
  rules.js          경기 진행: 체력·기세·필살기·견제·투구/타격/판정 흐름
  ai.js             AI 투수·타자
  actions.js        act()/applyAct(): 화면 조작과 온라인 상대 행동을 같은 경로로 처리
  sound.js          소리: 효과음(파일·합성)
  team.js           설정 상태(SET)·가상 선수(PLAYERS)·투수 카드(PCARDS)·타순
  decks.js          덱 저장(다섯 칸씩), 타순·수비 위치 바꾸기, 완성 여부
  net.js            실시간 대전 연결(Claude 안: room, 밖: PeerJS)
  ── 화면(WebGL 2D)
  gfx.js            그리기 엔진: 네모 배처·둥근 판 셰이더·글자·텍스처 모음(아틀라스)·변환·자르기
  ui.js             터치·끌기·스크롤·움직임 값, 버튼·판·서식 글·표·입력칸
  scene.js          장면 계산: 카메라, 지금 누가 어디 있는지(타석·수비·견제)
  art.js            그림: 말·타자·심판·공·카드·구장(캔버스 2D로 그려 텍스처로)
  view-home.js      메인 화면(상점·덱·플레이·친구/기록·설정)과 창들
  view-game.js      경기 화면: 점수판·투구판·손패·버튼·연출·정보 창
  app.js            화면 크기 맞추기, 매 프레임 그리기, render(), 화면 전환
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
