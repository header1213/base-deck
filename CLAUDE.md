# BaseDeck — 작업 안내 (Claude Code용)

카드 기반 야구 수 싸움 웹 게임. 빌드 없이 정적 파일로 동작하고 GitHub Pages(main 브랜치 루트)로 배포됩니다.

## 구조와 규칙
- 폴더 구조와 파일별 역할은 README.md 참고.
- `js/*.js`는 ES 모듈이 아닌 일반 `<script>`로 index.html에 적힌 순서대로 로드되며 전역 스코프를 공유합니다.
  - 파일을 추가하면 index.html의 `<script>` 순서를 신경 쓰세요. 로드 시점에 바로 실행되는 코드(예: main.js의 초기화)는 앞선 파일의 정의만 쓸 수 있습니다.
  - `top`, `location`, `name` 같은 브라우저 전역 이름으로 최상위 `const/let`을 만들지 마세요.
- 판정·진행 로직의 난수는 반드시 `rnd()` (온라인 대전 시드 동기화). UI 연출에만 `Math.random` 허용.
- 상태 변경은 `act({t:...})` → `applyAct0()` 경로로. 온라인 상대와 같은 결과가 나와야 합니다.
- 화면 문구는 한국어, 사용자에게 "틱" 같은 내부 단위를 보여주지 않습니다.
- 버전: 변경마다 `python3 tools/bump.py`로 올립니다. `js/rules.js`의 `VER`(형식 `YYYY.MM.DD-N`)와 index.html의 css·js 주소 `?v=`(브라우저 캐시 무효화)를 함께 맞춥니다. 손으로 고치지 마세요.
- 작업은 별도 지시가 없으면 main 브랜치에 바로 커밋·푸시합니다(GitHub Pages가 main만 배포하므로 브랜치 미리보기 링크가 없음).

## 확인 방법
- 스모크 테스트: `python3 tools/smoke.py` (AI와 한 경기를 끝까지, 페이지 오류 0이어야 통과)
- 수비 밸런스 확률: `node tools/sim/outcomes.js` — 무거운 시뮬레이션 반복은 피하고, 필요한 경우 반복 수를 작게.

## 현재 밸런스 기준(바꿀 때 사용자와 상의)
- 판정표 TABLE(js/data.js): 4·3·2점 × 높은(F)/가운데(N)/낮은(G).
- 클로스 플레이: 공·주자 도착 차이 ±CLOSE_W(.5) 이내, 동시면 세이프 30%(CLOSE_SAFE)에서 차이에 비례.
- 필드 FS=11, 송구 THROW=5, 병살 중계 RELAY .45+rnd·1, 내야 처리 IF_PICK 1, 베이스 커버 반응 COVER_REACT 1(거리 같으면 유격수·2루수 우선), 펜스 WALL 1.25, 뜬공 낙구 뒤 구름 FLY_ROLL 1, 뜬공 잡고 태그업 송구 준비 TAG_HOLD 1, 타자 최대 2루(BAT_MAX), 리드 LEAD 1·견제 아웃 5%.
- 기세: 필살기 한 번에 MO_NEED 10 소모, 최대 MO_MAX 25까지 보유.
