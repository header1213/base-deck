// 팀 구성 데이터: 설정 상태·선수·타순·덱 저장
// ───────── 설정 화면 ─────────
let SET={mode:'ai',side:'away',inn:3,step:'home',tab:'play',t:0,b:[null,null],info:null,msg:''};
// 게임 모드·내 팀(원정/홈/무작위)·이닝은 기기에 저장
try{const s=JSON.parse(localStorage.getItem('sbb-set'))||{};if(s.mode==='ai'||s.mode==='online')SET.mode=s.mode;if(['away','home','rand'].includes(s.side))SET.side=s.side;if([1,3,5,9].includes(s.inn))SET.inn=s.inn}catch(e){}
const saveSet=()=>{try{localStorage.setItem('sbb-set',JSON.stringify({mode:SET.mode,side:SET.side,inn:SET.inn}))}catch(e){}};
// 타자 선수(가상). c: 역할군(CLS), x: 특성·필살기 식별자. 특성은 타석에 있는 동안(플래시·헤르메스는 주자일 때도, 하인리히는 수비 때) 늘 적용,
// 필살기는 기세가 가득 찼을 때 공격 중에 한 번 쓴다(sp: 이름, sd: 설명, when: 쓸 수 있는 때)
// 역할군: 선수마다 하나. 공통 특성은 타격(bat)·수비(def) 하나씩. col: 선수 카드 테두리 색
const CLS={jet:{n:'제트',col:'#2f6fed',bat:'주자일 때 [질주]',def:'수비 범위가 넓습니다.'},
  laser:{n:'레이저',col:'#16a35a',bat:'구속 차이로 타이밍이 흔들리지 않습니다.',def:'타구 처리 시간이 짧습니다.'},
  cannon:{n:'캐논',col:'#e5484d',bat:'정타일 때 [강타]',def:'송구 속도가 빠릅니다.'},
  drill:{n:'드릴',col:'#d49400',bat:'스트라이크를 기다리면 [보충]',def:'베이스에서 공을 받을 때 주자를 더 잘 잡아냅니다.'}};
const clsTag=k=>{const P=PLAYERS[k],C=P&&CLS[P.c];return C?`<span class="cls cls-${P.c}">${C.n}</span>`:''};
// 선수 특성 한 줄: 개별 특성이 비어 있으면(역할군 공통 특성과 겹쳐 비운 선수) 표시하지 않음
// 키워드: 특성 설명 안의 [도금]·[강타 2] 같은 표시. 설명은 kwNote로 한 번만 덧붙임
const KW={질주:'달리는 속도가 빨라집니다 (1.5배. 겹치면 질주 2는 2배, 질주 3은 2.5배).',도금:'빗맞아도 정타처럼 판정합니다.',강타:'타구가 더 멀리 갑니다 (파워 +1, 숫자가 붙으면 그만큼).',
  간파:'이번 공이 아닌 구종 하나가 예상 후보에서 빠집니다 (숫자가 붙으면 그만큼).',압박:'투수 체력 −1 (숫자가 붙으면 그만큼).',보충:'다음 공에 카드를 1장 더 뽑습니다 (숫자가 붙으면 그만큼).',
  슬라이딩:'베이스에서 아슬아슬한 승부(클로스 플레이)가 되면 아웃될 확률이 절반으로 줄어듭니다.',도루:'투구와 함께 다음 베이스로 뜁니다. 느린 공일수록, 포수가 레이저·캐논이 아닐수록 성공하기 쉽습니다.',상승:'타구가 한 단계 높이 뜹니다 (땅볼 → 라인드라이브 → 뜬공, 숫자가 붙으면 그만큼).'};
const KW_RE=/\[(질주|도금|강타|간파|압박|보충|슬라이딩|도루|상승)( \d+)?\]/g;
const kwFmt=s=>s.replace(KW_RE,(m,k,n)=>`<b class="kw">${k}${n||''}</b>`);
const kwNote=s=>[...new Set([...s.matchAll(KW_RE)].map(m=>m[1]))].map(k=>`<small class="kwn"><b>${k}</b> ${KW[k]}</small>`).join('');
const trLine=(P,note)=>P.tr?`<b>[${P.tr}]</b> ${kwFmt(P.td)}${note?kwNote(P.td):''}`:'';
const PLAYERS={
  p01:{c:'jet',n:'플래시',bat:'좌',x:'flash',tr:'리드오프',td:'주자일 때, 견제 이후에도 리드를 유지합니다. 투수는 여러 번 견제할 수 있습니다.',sp:'번개처럼',sd:'주자일 때 쓸 수 있습니다. 이번 타석 동안 타구가 바로 잡히지 않고 떨어지면 홈까지 달립니다. 앞선 주자도 함께 들어옵니다.'},
  p02:{c:'laser',n:'호크',bat:'우',x:'hawk',tr:'기술적 타격',td:'낮은 공을 칠 때 [도금]',sp:'특급 작전',sd:'주자가 있을 때 쓸 수 있습니다. 다음 스윙에서 인플레이나 아웃이 나오지 않으면 모든 주자가 한 베이스씩 도루합니다. 3루 주자는 홈스틸로 득점합니다.'},
  p03:{c:'laser',n:'클라크',bat:'좌',x:'clark',tr:'인내심',td:'2스트라이크 뒤 [도금]',sp:'선구안',sd:'이번 타석 동안 헛스윙이 나오면 한 번에 한해, 공이 존 안이면 파울, 존 밖이면 볼로 바꿉니다.'},
  p04:{c:'cannon',n:'훌리오',bat:'우',x:'julio',tr:'거포',td:'헛스윙하면 [보충]',sp:'풀스윙',sd:'이번 타석 동안 타격 보정 +1'},
  p05:{c:'cannon',n:'레온',bat:'우',x:'leon',tr:'해결사',td:'득점권(2·3루 주자)에서 [강타]',sp:'클러치',sd:'풀카운트에서 쓸 수 있습니다. 이번 타석 동안 정타면 반드시 홈런이 됩니다.'},
  p06:{c:'laser',n:'발렌타인',bat:'좌',x:'val',tr:'육감',td:'공이 보이는 위치와 관계없이, 직전 공과 같은 구속이면 +1 보너스를 받습니다.',sp:'받아치기',sd:'다음 스윙에서 느린 공에 맞히면 정타·빗맞음에 관계없이 홈런이 됩니다.'},
  p07:{c:'cannon',n:'막심',bat:'우',x:'maxim',tr:'한방',td:'타석의 첫 스윙이 정타면 [강타 2]',sp:'홈런 스윙',sd:'다음 스윙이 정타면 반드시 홈런이 됩니다.'},
  p08:{c:'drill',n:'도미니크',bat:'우',x:'dom',tr:'끈질김',td:'정타여도 파울이 됩니다. 대신 덱이 다 떨어지면 [안간힘] 대신 [커트]를 받습니다.',sp:'커트, 커트!',sd:'타석 첫 공에서만 쓸 수 있습니다. 이번 타석 동안 빗맞음이 10번 나오면 투수가 쓰러지고 즉시 승리합니다.'},
  p09:{c:'drill',n:'노아',bat:'좌',x:'noah',tr:'집중력',td:'주자가 있을 때 볼을 골라내면 [압박]',sp:'한 수 위',sd:'주자가 있을 때 쓸 수 있습니다. 이번 타석 동안 볼을 골라내면 폭투가 되어 주자가 한 베이스씩 나아갑니다. 단, 3루 주자는 홈에 들어올 수 없습니다.'},
  p10:{c:'jet',n:'헤르메스',bat:'우',x:'hermes',tr:'민첩',td:'달릴 때 [슬라이딩]',sp:'기습 번트',sd:'다음 스윙에서 결과와 관계없이 모든 주자가 한 베이스 출루합니다. 단, 공이 가장 바깥 줄에 오면 실패하고 스트라이크가 됩니다.'},
  p11:{c:'drill',n:'루카',bat:'좌',x:'luca',tr:'정확한 눈',td:'타석에서 처음 볼을 골라내면, 다음 공이 스트라이크인지 볼인지 알 수 있습니다.',sp:'동체 시력',sd:'이번 공의 실제 도착 위치와 구종이 보입니다.'},
  p12:{c:'laser',n:'하인리히',bat:'우',x:'hein',tr:'관통',td:'타구를 치면 상대 수비수의 역할군 수비 특성이 발동하지 않습니다.',sp:'하드 히트',sd:'이번 타석 동안 뜬공·직선타가 잡히지 않고, 수비가 공을 줍는 시간이 생깁니다.'}};
// 기본 타순: 1 플래시 2 호크 3 발렌타인 4 훌리오 5 레온 6 막심 7 클라크 8 헤르메스 9 노아
const DEF_LINEUP=['p01','p02','p06','p04','p05','p07','p03','p10','p09'];
// 수비 위치는 선수에 고정하지 않고 타순 칸마다 사용자가 정한다(지명타자 포함 9자리, 투수는 투수 덱)
const POS=['C','1B','2B','3B','SS','LF','CF','RF','DH'],POSN={C:'포수','1B':'1루수','2B':'2루수','3B':'3루수',SS:'유격수',LF:'좌익수',CF:'중견수',RF:'우익수',DH:'지명타자'};
// 기본 수비 위치(타순 칸 순서): 제트·레이저는 내야, 캐논은 외야, 드릴은 1루
const DEF_POS=['SS','3B','DH','RF','LF','CF','C','2B','1B'];
const posOf=b=>Array.isArray(b&&b.pos)&&b.pos.length===9&&new Set(b.pos).size===9&&b.pos.every(p=>POS.includes(p))?b.pos:DEF_POS;
const lineupOf=b=>Array.isArray(b&&b.lineup)&&b.lineup.length===9&&b.lineup.every(k=>!k||PLAYERS[k])?b.lineup:DEF_LINEUP;
const blank=()=>({hand:'R',pit:[...PITCHERS[0].p],pdeck:presetPD(PITCHERS[0]),deck:{...BATTERS.bal.d},lineup:[...DEF_LINEUP],pos:[...DEF_POS]});
function loadB(t){try{const s=JSON.parse(localStorage.getItem('sbb-build-'+t));if(s&&s.pit&&s.deck&&s.pit.length>=NMIN&&s.pit.length<=NPIT&&s.pit.every(k=>PITCHES[k])&&Object.keys(s.deck).every(k=>CARDS[k])&&deckN(s.deck)===DECK_N&&deckC(s.deck)<=DECK_COST){if(!pdOk(s.pit,s.pdeck))s.pdeck=evenPD(s.pit);return s}}catch(e){}return blank()}
function saveB(t){try{localStorage.setItem('sbb-build-'+t,JSON.stringify({pit:SET.b[t].pit,pdeck:SET.b[t].pdeck,deck:SET.b[t].deck}))}catch(e){}}
function randB(){const P=PITCHERS[Math.random()*PITCHERS.length|0],K=Object.keys(BATTERS),D=BATTERS[K[Math.random()*K.length|0]];return{pit:[...P.p],pdeck:presetPD(P),deck:{...D.d},name:`${P.n} · ${D.n}`}}
