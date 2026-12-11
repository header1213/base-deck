// 팀 구성 데이터: 설정 상태·선수·타순·덱 저장
// ───────── 설정 화면 ─────────
let SET={mode:'ai',side:'away',inn:3,step:'home',tab:'play',t:0,b:[null,null],info:null,msg:''};
// 게임 모드·내 팀(원정/홈/무작위)·이닝은 기기에 저장
try{const s=JSON.parse(localStorage.getItem('sbb-set'))||{};if(s.mode==='ai'||s.mode==='online')SET.mode=s.mode;if(['away','home','rand'].includes(s.side))SET.side=s.side;if([1,3,5,9].includes(s.inn))SET.inn=s.inn}catch(e){}
const saveSet=()=>{try{localStorage.setItem('sbb-set',JSON.stringify({mode:SET.mode,side:SET.side,inn:SET.inn}))}catch(e){}};
// 타자 선수(가상). x: 특성·필살기 식별자. 특성은 타석에 있는 동안(플래시·헤르메스는 주자일 때도, 하인리히는 수비 때) 늘 적용,
// 필살기는 기세가 가득 찼을 때 공격 중에 한 번 쓴다(sp: 이름, sd: 설명, when: 쓸 수 있는 때)
const PLAYERS={
  p01:{n:'플래시',bat:'좌',x:'flash',tr:'리드오프',td:'주자일 때, 견제 이후에도 리드를 유지합니다. 투수는 여러 번 견제할 수 있습니다.',sp:'번개처럼',sd:'주자일 때 쓸 수 있습니다. 이번 타석 동안 타구가 바로 잡히지 않고 떨어지면 홈까지 달립니다. 앞선 주자도 함께 들어옵니다.'},
  p02:{n:'호크',bat:'우',x:'hawk',tr:'기술적 타격',td:'낮은 공의 연한 칸 컨택 +2',sp:'특급 작전',sd:'주자가 있을 때 쓸 수 있습니다. 다음 스윙에서 정타나 아웃이 나오지 않으면 모든 주자가 한 베이스씩 도루합니다. 3루 주자는 홈스틸로 득점합니다.'},
  p03:{n:'클라크',bat:'좌',x:'clark',tr:'정확한 눈',td:'2스트라이크 뒤 연한 칸 컨택 +2',sp:'선구안',sd:'이번 타석 동안 헛스윙이 나오면 한 번에 한해, 공이 존 안이면 파울, 존 밖이면 볼로 바꿉니다.'},
  p04:{n:'훌리오',bat:'우',x:'julio',tr:'거포',td:'진한 칸으로 앞으로 보내면 파워 +1',sp:'풀스윙',sd:'이번 타석 동안 컨택 +1'},
  p05:{n:'레온',bat:'우',x:'leon',tr:'해결사',td:'득점권(2·3루 주자)에서 파워 +1',sp:'클러치',sd:'풀카운트에서 쓸 수 있습니다. 이번 타석 동안 진한 칸에 맞히면 반드시 홈런이 됩니다.'},
  p06:{n:'발렌타인',bat:'좌',x:'val',tr:'육감',td:'공이 보이는 위치와 관계없이, 직전 공과 같은 구속이면 +1 보너스를 받습니다.',sp:'받아치기',sd:'다음 스윙에서 느린 공에 맞히면 진한 칸·연한 칸에 관계없이 홈런이 됩니다.'},
  p07:{n:'막심',bat:'우',x:'maxim',tr:'한방',td:'손패가 1장이면 컨택 +1',sp:'홈런 스윙',sd:'다음 스윙에서 진한 칸에 맞히면 반드시 홈런이 됩니다.'},
  p08:{n:'도미니크',bat:'우',x:'dom',tr:'끈질김',td:'진한 칸에 맞혀도 파울이 됩니다. 대신 덱이 다 떨어지면 [안간힘] 대신 [커트]를 받습니다.',sp:'커트, 커트!',sd:'타석 첫 공에서만 쓸 수 있습니다. 이번 타석 동안 연한 칸에 15번 맞히면 투수가 쓰러지고 즉시 승리합니다.'},
  p09:{n:'노아',bat:'좌',x:'noah',tr:'집중력',td:'구속 차이로 타이밍이 흔들리지 않습니다.',sp:'한 수 위',sd:'주자가 있을 때 쓸 수 있습니다. 이번 타석 동안 볼을 골라내면 폭투가 되어 주자가 한 베이스씩 나아갑니다. 단, 3루 주자는 홈에 들어올 수 없습니다.'},
  p10:{n:'헤르메스',bat:'우',x:'hermes',tr:'민첩',td:'주루 속도가 약간 빠릅니다.',sp:'기습 번트',sd:'다음 스윙에서 결과와 관계없이 모든 주자가 한 베이스 출루합니다. 단, 공이 가장 바깥 줄에 오면 실패하고 스트라이크가 됩니다.'},
  p11:{n:'루카',bat:'좌',x:'luca',tr:'인내심',td:'스트라이크를 기다려도 손패를 잃지 않습니다.',sp:'동체 시력',sd:'이번 공의 실제 도착 위치와 구종이 보입니다.'},
  p12:{n:'하인리히',bat:'우',x:'hein',tr:'강견',td:'수비 위치에 있을 때 송구 속도 +2',sp:'하드 히트',sd:'이번 타석 동안 뜬공·직선타가 잡히지 않고, 수비가 공을 줍는 시간이 생깁니다.'}};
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
