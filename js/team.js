// 팀 구성 데이터: 설정 상태·선수·타순·덱 저장
// ───────── 설정 화면 ─────────
let SET={mode:'ai',side:'away',inn:3,step:'home',tab:'play',t:0,b:[null,null],info:null,msg:''};
// 게임 모드·내 팀(원정/홈/무작위)·이닝은 기기에 저장
try{const s=JSON.parse(localStorage.getItem('sbb-set'))||{};if(s.mode==='ai'||s.mode==='online')SET.mode=s.mode;if(['away','home','rand'].includes(s.side))SET.side=s.side;if([1,3,5,9].includes(s.inn))SET.inn=s.inn}catch(e){}
const saveSet=()=>{try{localStorage.setItem('sbb-set',JSON.stringify({mode:SET.mode,side:SET.side,inn:SET.inn}))}catch(e){}};
// 타자 선수(가상). 특성·필살기는 아직 이름과 설명만 있고 경기에는 적용되지 않음
const PLAYERS={
  p01:{n:'한도윤',bat:'좌',tr:'리드오프',td:'볼넷으로 나가면 기세 +1',sp:'번개 출루'},
  p02:{n:'서지후',bat:'우',tr:'작전 수행',td:'주자가 있으면 땅볼 진루 +1',sp:'히트 앤 런'},
  p03:{n:'강태민',bat:'좌',tr:'정확한 눈',td:'2스트라이크 뒤 연한 칸 +1',sp:'선구안'},
  p04:{n:'오세훈',bat:'우',tr:'거포',td:'진한 칸 정타 시 거리 +1',sp:'풀스윙'},
  p05:{n:'최민혁',bat:'우',tr:'클러치',td:'득점권에서 파워 +1',sp:'해결사'},
  p06:{n:'윤재원',bat:'좌',tr:'당겨치기',td:'몸쪽 공 정타 확률 증가',sp:'라인드라이브'},
  p07:{n:'정우성',bat:'우',tr:'한 방',td:'손패가 1장이면 파워 +1',sp:'홈런 스윙'},
  p08:{n:'임하준',bat:'우',tr:'끈질김',td:'파울마다 기세 +1',sp:'커트 신공'},
  p09:{n:'배준서',bat:'좌',tr:'컨택',td:'연한 칸 맞으면 가끔 안타',sp:'밀어치기'},
  p10:{n:'신유찬',bat:'우',tr:'빠른 발',td:'내야 땅볼 세이프 확률 증가',sp:'기습 번트'},
  p11:{n:'문겸',bat:'좌',tr:'선구안',td:'볼 판정 시 다음 공 +1',sp:'참을성'},
  p12:{n:'황선우',bat:'우',tr:'강견',td:'수비 송구 속도 증가',sp:'레이저 송구'}};
const DEF_LINEUP=['p01','p02','p03','p04','p05','p06','p07','p08','p09'];
// 수비 위치는 선수에 고정하지 않고 타순 칸마다 사용자가 정한다(지명타자 포함 9자리, 투수는 투수 덱)
const POS=['C','1B','2B','3B','SS','LF','CF','RF','DH'],POSN={C:'포수','1B':'1루수','2B':'2루수','3B':'3루수',SS:'유격수',LF:'좌익수',CF:'중견수',RF:'우익수',DH:'지명타자'};
const DEF_POS=['CF','SS','RF','1B','3B','LF','DH','C','2B'];
const posOf=b=>Array.isArray(b&&b.pos)&&b.pos.length===9&&new Set(b.pos).size===9&&b.pos.every(p=>POS.includes(p))?b.pos:DEF_POS;
const lineupOf=b=>Array.isArray(b&&b.lineup)&&b.lineup.length===9&&b.lineup.every(k=>!k||PLAYERS[k])?b.lineup:DEF_LINEUP;
const blank=()=>({hand:'R',pit:[...PITCHERS[0].p],pdeck:presetPD(PITCHERS[0]),deck:{...BATTERS.bal.d},lineup:[...DEF_LINEUP],pos:[...DEF_POS]});
function loadB(t){try{const s=JSON.parse(localStorage.getItem('sbb-build-'+t));if(s&&s.pit&&s.deck&&s.pit.length>=NMIN&&s.pit.length<=NPIT&&s.pit.every(k=>PITCHES[k])&&Object.keys(s.deck).every(k=>CARDS[k])&&deckN(s.deck)===DECK_N&&deckC(s.deck)<=DECK_COST){if(!pdOk(s.pit,s.pdeck))s.pdeck=evenPD(s.pit);return s}}catch(e){}return blank()}
function saveB(t){try{localStorage.setItem('sbb-build-'+t,JSON.stringify({pit:SET.b[t].pit,pdeck:SET.b[t].pdeck,deck:SET.b[t].deck}))}catch(e){}}
function randB(){const P=PITCHERS[Math.random()*PITCHERS.length|0],K=Object.keys(BATTERS),D=BATTERS[K[Math.random()*K.length|0]];return{pit:[...P.p],pdeck:presetPD(P),deck:{...D.d},name:`${P.n} · ${D.n}`}}
