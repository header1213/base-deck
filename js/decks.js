// 덱 저장과 구성: 투수 덱·타자 덱 다섯 칸씩, 타순·수비 위치 바꾸기, 완성 여부(화면은 js/view-home.js)
const PROF={gold:1000,dia:0,lv:1}; // 재화·레벨은 아직 자리만(계정 연동 후 실제 값)
// 덱 슬롯: 투수 덱과 타자 덱을 따로 5칸씩. {pcur,bcur,p:[{name,pk,hand,pit,pdeck}],b:[{name,deck,lineup,pos}]}. pk: 투수 카드, hand는 투수 카드를 따름
const NDECK=5;
const pPart=(d,name)=>{const pk=pcKey(d);return{name,pk,hand:PCARDS[pk].hand,pit:d.pit,pdeck:d.pdeck}};
const bPart=(d,name)=>({name,deck:d.deck,lineup:d.lineup,pos:d.pos});
const clampI=v=>Math.max(0,Math.min(NDECK-1,v|0));
function loadDecks(){
  let s=null;try{s=JSON.parse(localStorage.getItem('sbb-decks'))}catch(e){}
  if(s&&Array.isArray(s.p)&&Array.isArray(s.b)&&s.p.length===NDECK&&s.b.length===NDECK){
    s.p=s.p.map((d,i)=>d&&Array.isArray(d.pit)&&d.pdeck?d:pPart(blank(),`투수 덱 ${i+1}`));
    s.b=s.b.map((d,i)=>d&&d.deck?d:bPart(blank(),`타자 덱 ${i+1}`));
    s.pcur=clampI(s.pcur);s.bcur=clampI(s.bcur);return s}
  // 예전 형식(투수·타자가 한 슬롯): 슬롯마다 둘로 나눔
  if(s&&Array.isArray(s.list)&&s.list.length===NDECK){
    const L=s.list.map((d,i)=>d&&d.pit&&d.deck&&d.pdeck?d:{...blank(),name:`덱 ${i+1}`});
    return{pcur:clampI(s.cur),bcur:clampI(s.cur),p:L.map(d=>pPart(d,d.name)),b:L.map(d=>bPart(d,d.name))}}
  const first=loadB(0),B0=d=>({...blank(),...d});
  return{pcur:0,bcur:0,p:Array.from({length:NDECK},(_,i)=>pPart(i?blank():B0(first),`투수 덱 ${i+1}`)),b:Array.from({length:NDECK},(_,i)=>bPart(i?blank():B0(first),`타자 덱 ${i+1}`))}}
// 예전 기본 타순·수비 위치(도미니크 포함)를 손대지 않은 슬롯은 새 기본값으로 바꿈
const OLD_LU=['p01','p02','p03','p04','p05','p06','p07','p08','p09'],OLD_POS=['CF','SS','RF','1B','3B','LF','DH','C','2B'],sameA=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>x===b[i]);
const decks=()=>SET.decks||(SET.decks=(()=>{const s=loadDecks();s.b.forEach(d=>{d.deck=trimDeck(mergeDeck(d.deck));if(sameA(d.lineup,OLD_LU)&&(d.pos==null||sameA(d.pos,OLD_POS))){d.lineup=[...DEF_LINEUP];d.pos=[...DEF_POS]}});s.p.forEach(d=>{d.pk=pcKey(d);d.hand=PCARDS[d.pk].hand});return s})());
const myP=()=>decks().p[decks().pcur], myBt=()=>decks().b[decks().bcur];
// 경기에 들고 가는 구성: 고른 투수 덱 + 고른 타자 덱
const my=()=>{const P=myP(),T=myBt();return{name:`${P.name} · ${T.name}`,pk:P.pk,hand:P.hand,pit:P.pit,pdeck:P.pdeck,deck:T.deck,lineup:T.lineup,pos:T.pos}};
const pOk=d=>!!d&&Array.isArray(d.pit)&&d.pit.every(k=>PITCHES[k])&&pdOk(d.pit,d.pdeck);
const bOk=d=>!!d&&luFull(d)&&!!d.deck&&Object.keys(d.deck).every(k=>CARDS[k]&&!CARDS[k].tmp&&d.deck[k]>=1&&d.deck[k]<=MAX_COPY)&&deckN(d.deck)===DECK_N&&deckC(d.deck)<=DECK_COST;
const saveMy=()=>{try{localStorage.setItem('sbb-decks',JSON.stringify(decks()))}catch(e){}};
// 타순·수비 위치 바꾸기(끌어다 놓기·두 칸 차례로 누르기). ord: 타순 i↔j(수비 위치도 선수를 따라감), pos: 두 위치의 선수 맞바꿈
function luSwap(g,a,b){const T=myBt(),lu=[...lineupOf(T)],lp=[...posOf(T)];
  if(g==='ord'){const i=+a,j=+b;[lu[i],lu[j]]=[lu[j],lu[i]];[lp[i],lp[j]]=[lp[j],lp[i]]}
  else{const i=lp.indexOf(a),j=lp.indexOf(b);if(i<0||j<0)return;lp[i]=b;lp[j]=a}
  T.lineup=lu;T.pos=lp;SET.lmsg='';saveMy();render()}
const cellsOf=k=>{const s=CARDS[k].p.join('');return{d:[...s].filter(x=>x==='D').length,l:[...s].filter(x=>x==='L').length}};
const OWNED=k=>true;
const MIS_DAY={t:'AI 대전에서 1승 하기',v:0,n:1}; // 대표 미션(진행도 저장은 추후) // 아직 모든 카드 보유(해금 구조는 추후)
function modeLabel(){return SET.mode==='ai'?`AI 대전 · ${SET.side==='home'?'▼ 홈':SET.side==='rand'?'무작위':'▲ 원정'} · ${GAME_INN}회`:'실시간 대전 · 방 코드'}
