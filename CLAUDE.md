# BaseDeck — 작업 안내 (Claude Code용)

카드 기반 야구 수 싸움 웹 게임. 빌드 없이 정적 파일로 동작하고 GitHub Pages(main 브랜치 루트)로 배포됩니다.

## 구조와 규칙
- 폴더 구조와 파일별 역할은 README.md 참고.
- `js/*.js`는 ES 모듈이 아닌 일반 `<script>`로 index.html에 적힌 순서대로 로드되며 전역 스코프를 공유합니다.
  - 파일을 추가하면 index.html의 `<script>` 순서를 신경 쓰세요. 로드 시점에 바로 실행되는 코드(예: app.js의 초기화)는 앞선 파일의 정의만 쓸 수 있습니다.
  - `top`, `location`, `name` 같은 브라우저 전역 이름으로 최상위 `const/let`을 만들지 마세요.
- 판정·진행 로직의 난수는 반드시 `rnd()` (온라인 대전 시드 동기화). UI 연출에만 `Math.random` 허용.
- 상태 변경은 `act({t:...})` → `applyAct0()` 경로로. 온라인 상대와 같은 결과가 나와야 합니다.
- 화면은 HTML/CSS가 아니라 캔버스 하나에 WebGL 2D로 전부 그림(gfx.js → ui.js → art.js·scene.js → view-home.js·view-game.js → app.js). DOM은 로딩 화면, 보이지 않는 글자 입력칸(#tin), WebGL 불가 안내, 규칙 글 `<template id="rulesSrc">`뿐. HTML 버튼·CSS를 새로 만들지 마세요.
  - 매 프레임 전체를 다시 그리는 방식: 그리는 함수가 `ui.btn('id',x,y,w,h,'글',{st,fn})`·`ui.hit()`으로 누를 자리도 함께 등록. 나중에 그린 것이 위. 창은 `modal()`.
  - 마우스 포인터 모양은 ui.js setCur()가 맨 위 누를 자리로 정함(fn 있으면 손가락, off·block이면 기본). 다른 모양은 hit에 `cur:'grab'`처럼 지정.
  - 좌표는 폭 390 기준 단위(APP.VW×APP.VH). 배치 셋: port(세로)·wide(넓은 화면, 양옆 정보 판)·land(가로 휴대폰). 바꾸면 셋 다 확인.
  - 아래쪽 단추는 높이 44 이상, 화면 끝에서 띄움. 브라우저·기기 막대에 가리는 높이는 APP.sb(app.js measure)로 들어오니 바닥에 붙는 것은 `APP.VH-APP.sb` 기준으로 배치.
  - '결과 자동 넘기기'가 켜져 있으면 다음 단추를 그리지 않고 view-game.js autoStep()이 넘김(정보 창·다시 보기 동안 멈췄다 이어짐).
  - 겉모습 기준은 원래의 깔끔한 화면: 평평한 면 + 얇은 선 1px + 강조색 하나(라이트 #074CA1, 다크 #F5C518), 모서리 8~14, 본문 Noto Sans KR, 제목·숫자 G마켓 산스, 선수 이름 이사만루. 광택·굵은 남색 테두리·알약 단추·리본 제목·빛 번짐·금색 그라데이션은 쓰지 않음. 화려한 연출은 아웃 도장·필살기 띠·공수 교대에만.
  - 색은 `PAL`(ui.js THEMES 라이트/다크 두 벌)에서만 가져오고 '#fff' 같은 바탕색을 직접 쓰지 않음. 바꾸면 두 테마 모두 확인. 공통 부품: panel·btn(white/pri/red/sp)·tabs·seg·pick·chip·bar, 목록 한 줄은 view-home.js rowBox().
  - 테마는 js/theme.js(라이트·다크·실시간 auto·적응형 sys). 지금 밝기는 THEME(), 사용자가 고른 값은 themeSet(). 실시간은 위치 권한 없이 시간대의 대표 도시 좌표(TZ_POS)로 일출·일몰을 계산.
  - 규칙 코드는 상태만 바꾸고 `render()` 호출 → 경기는 gvSync()가 보여 줄 연출(투구·필살기 띠·수비·견제)을 정함. 값이 계속 변하면 `ui.inval()`.
  - 그림은 `gx.sprite(key,w,h,draw)`로 한 번만 그려 재사용. key에 모양을 바꾸는 값을 모두 넣고, 매 프레임 달라지는 값은 넣지 않음. ctx.filter와 정규식 lookbehind는 사파리 때문에 금지.
  - 글자 선명도: gx.text는 배율이 멈춰 있으면 화면 픽셀과 1:1로 그려 정수 픽셀에 놓음(still·px). 글자 그림을 늘이거나 줄여 붙이지 말고 크기 s를 바꿀 것. 해상도 자동 낮추기(app.js APP.q)는 기기 평소 프레임보다 훨씬 느릴 때만.
  - 글은 `ui.rich('<b class="gold">…</b>')`(b·small·br·span과 red/gold/blue/grn/muted/kw).
- 화면 문구는 한국어, 사용자에게 "틱" 같은 내부 단위를 보여주지 않습니다.
- 3D(three.js) 경기장과 예전 HTML/CSS 화면은 `3d-stadium` 브랜치에 보관.
- 버전: 변경마다 `python3 tools/bump.py`로 올립니다. `js/rules.js`의 `VER`(형식 `YYYY.MM.DD-N`)와 index.html의 js 주소 `?v=`(브라우저 캐시 무효화)를 함께 맞춥니다. 손으로 고치지 마세요.
- 작업은 별도 지시가 없으면 main 브랜치에 바로 커밋·푸시합니다(GitHub Pages가 main만 배포하므로 브랜치 미리보기 링크가 없음).

## 확인 방법
- 스모크 테스트: `python3 tools/smoke.py` (AI와 한 경기를 끝까지, 페이지 오류 0이어야 통과. 가로 화면은 `python3 tools/smoke.py 844 390`). 누를 자리는 브라우저에서 `ui.ids()`·`ui.center('id')`로 찾음
- 수비 밸런스 확률: `node tools/sim/outcomes.js` — 무거운 시뮬레이션 반복은 피하고, 필요한 경우 반복 수를 작게.

## 현재 밸런스 기준(바꿀 때 사용자와 상의)
- 타격 판정 사다리(js/ai.js resolve): 보정 합계(키워드 [강화] +1·[약화] −1. 구속 변화 [강화]/없음/[약화], 구위 [약화]·[약화 2], 특성·필살기 [강화])로 정타는 +1↑ 완벽·0 좋은·−1↓ 약한, 빗맞음은 +1↑ 빗맞은 타구·0 이하 파울([약화]가 몇 개든). 예외로 위닝샷과 스핀 [회전력](2스트라이크·움직임 2칸 구종, bigMv)은 빗맞으면 헛스윙. 도금이면 빗맞음도 정타 사다리.
- 판정표 TABLE(js/data.js): 완벽(4)·좋은(3)·약한(2) × 높은(F)/가운데(N)/낮은(G). 빗맞은 타구 BLOOP는 좋은 타구보다 조금 낮은 생존율(기본 수비 뜬 47%·땅 34%).
- 커트, 커트!(도미니크) 승리 조건 DOM_WIN 10.
- 클로스 플레이: 공·주자 도착 차이 ±CLOSE_W(.5) 이내, 동시면 세이프 30%(CLOSE_SAFE)에서 차이에 비례. ±CLOSE_VIS(1) 이내(내야수 처리 세이프 포함)는 결과 그대로 두고 연출만 클로스 플레이(near).
- 필드 FS=11, 송구 THROW=5, 병살 중계 RELAY .45+rnd·1, 내야 처리 IF_PICK 1, 베이스 커버 반응 COVER_REACT 2(거리 같으면 유격수·2루수 우선), 펜스 WALL 1.25, 뜬공 낙구 뒤 구름 FLY_ROLL 1, 뜬공 잡고 태그업 송구 준비 TAG_HOLD 1, 타자 진루 제한 없음(공보다 먼저 닿는 가장 먼 베이스), [질주] n = 주루 속도 ×(2+n)/2(제트 주자 1), 리드 LEAD 1·견제 아웃 5%.
- 경기: 3이닝 고정(GAME_INN, js/rules.js), 연장 최대 2회. 이닝 고르기 없음.
- 투수 체력: STA_MAX 20, 공수 교대 회복 없음. 투구 1(구속 2단계 차 +1), 타자 아웃 +3·병살 +5(OUT_REC). 7 이상 정상·3~6 지침([간파])·0~2 한계([간파]+움직임 2칸→1칸).
- 손패: 투수 2장 들고 시작 → 매 투구 1장 뽑아 3장 중에서(3구종 덱은 한 장 더, pHand). 타자 2장 들고 시작 → 매 공 1장(첫 공 3장 중에서, 포트리스 +1). 견제로 버린 투수 카드는 그 타석 동안만 줄고 다음 타석 첫 공 때 메움(pc.pkl → ref). 타임아웃(act 'visit'): 수비 이닝마다 1번, 구종 덱 전체를 다시 섞어 손패 새로.
- 기세: 필살기 한 번에 MO_NEED 10 소모, 최대 MO_MAX 25까지 보유.
- 도루(키워드 [도루], js/defense.js): 주자 도착 = RUN_LEAD .5 + (4 − 리드)×1칸 시간, 공 도착 = 구속별 STEAL_D 빠름 .4·중간 .7·느림 1 + 포수 처리 STEAL_HOLD 1(레이저 −.5) + 송구 4칸(캐논 빠름). 제트 주자 성공률 12·31·73%. 도루 버튼(ON이면 1·2루 주자 모두, 타석마다 OFF·설정 '도루 유지하기'면 유지): 포수는 가장 앞선 주자에게만 송구, 뒤 주자는 송구 없이 세이프. 3루 주자 홈스틸은 특성·필살기로만(stealers()에 넣으면 doSteal이 홈 판정).
- 키워드는 js/team.js KW(설명)와 KW_RE에 함께 등록. [간파]·[압박]·[보충]·[슬라이딩]·[도루]·[상승]은 kanpa/press/refill/slideN/stealers·doSteal/liftN로 구현.
- 타격 보정 +1/−1은 화면 문구에서 늘 [강화]/[약화]로 씁니다("+1", "보정 +1" 같은 표기 금지).
- 몸에 맞는 공(전체 규칙): 타자 몸쪽 끝 세로줄(우타 0열, 좌타 6열, js/rules.js hbpC)로 온 공을 기다리면 출루(call 'H', 밀어내기).
- 선수 특성·필살기는 PLAYERS의 x(식별자)로 판정 코드에서 찾습니다. 필살기 조건은 rules.js bspOpts, 다음 스윙형은 NEXT_SW, 주자 필살기는 RUN_SP, 켜고 끄는 특성은 TR_TOG. 트윈 [잔상]은 스윙 뒤 phase 'zan'(act 'zan')에서 고름.
- 선수 카드 모양: js/art.js playerCardDraw()(폭 80×112 기준), 화면에는 drawPCard(k,x,y,w). 위 이름 띠(이사만루 Bold 기울임), 아래 줄 왼쪽 좌/우타(투수는 좌/우투) 문양 markDraw()·오른쪽 역할군(원색), 일러스트 배경은 어두운 톤. 특성·필살기는 카드가 아니라 상세 창(SET.modal 'pdet')에서.
- 덱 편집 '선수 카드'(view-home.js deckOrder): 왼쪽 타순은 카드를 쌓아 이름 띠만 보이고 맨 아래는 덱 상자가 가림, 오른쪽은 수비 위치 작은 카드. 끌어다 놓기는 dndHit().
- 투수 카드: js/team.js PCARDS(q01~q08: 좌/우투 hand·특성 x·tr/td·고유 필살기 sp/sd). 역할군 없음, 구종은 자유. 경기 중 G.pk[팀], 판정 코드는 ptX()/pcX(t)로 x를 찾음. 필살기 선택지 spOpts(공용 rise·win + 고유), 타석 지속형(PSA_ON: tempo·bolt·anchor)은 G.psa(startAB에서 초기화). 움직임형(spin·fall·rev)은 effFor. 덱 저장엔 pk, 예전 덱은 pcKey로 우투 → 앵커·좌투 → 스핀. 추천 덱 PITCHERS마다 pk 짝.  덱 편집 '투수 덱'은 내 덱에 든 것(투수 카드 1장 → 구종·장수)을 먼저, 고를 것(추천 구성·구종 12개)은 아래에. 다른 투수 카드는 교체 창(SET.modal 'pcs')에서만 보임. 특성·필살기 효과를 바꾸면 경기당 실점 차가 대략 0.5~1.5점 안에 들게(docs/pitcher-ideas.md 11-6).
- 스윙 덱: DECK_N 8장, 비용 DECK_COST 27 이하(js/data.js). 예전 저장 덱은 trimDeck으로 8장으로 줄임. 타자 덱은 타순 9명을 모두 채워야 완성(bOk·buildOk의 luFull).
