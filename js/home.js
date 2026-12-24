// 메인 화면(하단 탭): 상점·덱·플레이·친구/기록·설정
// ───────── 메인 화면(하단 탭) ─────────
const PROF={gold:1000,dia:0,lv:1}; // 재화·레벨은 아직 자리만(계정 연동 후 실제 값)
const ICON={
  shop:'<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  deck:'<rect x="4" y="5" width="11" height="15" rx="2"/><path d="M9 3h9a2 2 0 0 1 2 2v13"/>',
  play:'<circle cx="12" cy="12" r="8.5"/><path d="M7.5 5.5c2.2 3.6 2.2 9.4 0 13M16.5 5.5c-2.2 3.6-2.2 9.4 0 13"/>',
  soc:'<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.6-3 2.9-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><circle cx="17" cy="8" r="2.4"/><path d="M15.5 13.6c2.6-.4 4.6 1.2 5 4"/>',
  set:'<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>'};
const TABS=[['shop','상점'],['deck','덱'],['play','플레이'],['soc','친구·기록'],['set','설정']];
const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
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
const PEN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>';
const deckSlots=(act,kd)=>{const L=decks()[kd],cur=kd==='p'?decks().pcur:decks().bcur,ok=kd==='p'?pOk:bOk;return`<div class="slots">${L.map((d,i)=>`<button class="${cur===i?'on':''}${ok(d)?'':' inc'}" data-act="${act}" data-v="${i}" aria-label="${esc(d.name)}${ok(d)?'':' (미완성)'}">${i+1}</button>`).join('')}</div>`};
const cellsOf=k=>{const s=CARDS[k].p.join('');return{d:[...s].filter(x=>x==='D').length,l:[...s].filter(x=>x==='L').length}};
const OWNED=k=>true;
const MIS_DAY={t:'AI 대전에서 1승 하기',v:0,n:1}; // 대표 미션(진행도 저장은 추후) // 아직 모든 카드 보유(해금 구조는 추후)
function modeLabel(){return SET.mode==='ai'?`AI 대전 · ${SET.side==='home'?'▼ 홈':SET.side==='rand'?'무작위':'▲ 원정'} · ${GAME_INN}회`:'실시간 대전 · 방 코드'}
function renderSetup(){
  const tab=SET.tab||'play',ti=tabIx(tab),from=SET.tabR!=null?tabIx(SET.tabR):ti;
  const top=`<header class="topbar"><span class="res"><i class="cg"></i>골드 <b>${PROF.gold.toLocaleString()}</b></span><span class="res"><i class="cd"></i>다이아 <b>${PROF.dia}</b></span><span class="res lv">레벨 <b>${PROF.lv}</b></span></header>`;
  const nav=`<nav class="tabbar" aria-label="메뉴">${TABS.map(([k,n])=>`<button class="${tab===k?'on':''}" data-act="tab" data-v="${k}" aria-current="${tab===k?'page':'false'}">${ico(k)}<span>${n}</span></button>`).join('')}</nav>`;
  // 탭 화면 다섯 개를 옆으로 붙여 두고(트랙), 지금 탭만큼 밀어서 보여줌. 탭마다 스크롤 위치는 따로 기억
  const sc=SET.sc||(SET.sc={});$('setup').querySelectorAll('.tabbody').forEach(el=>{sc[el.dataset.tab]=el.scrollTop});SET.tabR=tab;
  const bodies=TABS.map(([k])=>`<div class="tabbody t-${k}" data-tab="${k}"${k===tab?'':' inert'}>${TAB_BODY[k]()}</div>`).join('');
  // 이전 위치(탭 버튼이면 이전 탭, 스와이프면 손을 뗀 위치)에서 새 탭으로 미끄러지듯 이동
  const start=SET.slideFrom!=null?SET.slideFrom:-from*100,end=-ti*100;SET.slideFrom=null;
  $('setup').innerHTML=top+`<div class="tabview"><div class="tabtrack" style="transform:translateX(${start}%)">${bodies}</div></div>`+nav+modalHtml();
  $('setup').querySelectorAll('.tabbody').forEach(el=>{if(sc[el.dataset.tab])el.scrollTop=sc[el.dataset.tab]});
  if(start!==end){const tr=$('setup').querySelector('.tabtrack');if(reduced())tr.style.transform=`translateX(${end}%)`;else{void tr.offsetWidth;tr.classList.add('anim');tr.style.transform=`translateX(${end}%)`}}
}
const tabIx=k=>Math.max(0,TABS.findIndex(([x])=>x===k));
const TAB_BODY={play:()=>playTab(),deck:()=>deckTab(),shop:()=>shopTab(),soc:()=>socTab(),set:()=>setTab()};
function playTab(){
  const c=CAMS.bat,fs=Object.keys(FIELD).filter(k=>k!=='C').map(k=>wp(FIELD[k][2])).sort((a,b)=>b[1]-a[1]).map(([X,Z])=>fig(X,Z,c,TCOL[1],'')).join('');
  const P=myP(),T=myBt();
  return`<section class="season"><div><b>시즌 1 · 개막 준비</b><span>시즌 패스와 보상은 준비 중이에요</span></div><div class="bar"><i style="width:0%"></i></div><small>0 / 30</small></section>
  <section class="arena"><svg class="hero" viewBox="0 30 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${stadium(c,'h')}${fs}</svg>
    <div class="arenattl"><h1>BaseDeck</h1><p>구종과 코스를 숨기는 투수, 카드로 노려치는 타자</p></div>
    <button class="misbtn" data-act="mispanel"><span class="mk">일일 미션</span><b>${MIS_DAY.t}</b><span class="mb"><i style="width:${MIS_DAY.v/MIS_DAY.n*100}%"></i></span><span class="mv">${MIS_DAY.v} / ${MIS_DAY.n}</span></button></section>
  <button class="modesel" data-act="modepanel"><span>게임 모드</span><b>${modeLabel()}</b><i>▾</i></button>
  <div class="ballrow"><button class="side1" data-act="deckpanel" data-v="p"><small>투수 덱</small><b>${esc(P.name)}</b>${pOk(P)?'':'<em>미완성</em>'}</button>
    <button class="playball" data-act="playball" aria-label="경기 시작"><span>PLAY<br>BALL</span></button>
    <button class="side1" data-act="deckpanel" data-v="b"><small>타자 덱</small><b>${esc(T.name)}</b>${bOk(T)?'':'<em>미완성</em>'}</button></div>`;
}
// 투수 카드 설명(덱 편집 위쪽·교체 창 공용)
const pcInfo=k=>{const Q=PCARDS[k];return`<h3><span class="btnm">${Q.n}</span> <small>${Q.hand==='L'?'좌투':'우투'}</small></h3>
  <p><b>특성 [${Q.tr}]</b> ${kwFmt(Q.td)}</p><p><b>필살기 [${Q.sp}]</b> ${kwFmt(Q.sd)}</p><p class="muted">어울리는 덱: ${Q.ex}</p>`};
function deckTab(){
  const dk=SET.dk||'bat',B=dk==='pit'?myP():myBt();
  const sw=`<div class="seg2"><button class="${dk==='bat'?'on':''}" data-act="dk" data-v="bat">타자 덱</button><button class="${dk==='pit'?'on':''}" data-act="dk" data-v="pit">투수 덱</button></div>
  <div class="dkrow">${deckSlots('slot',dk==='pit'?'p':'b')}<button class="dname" data-act="rename" aria-label="덱 이름 바꾸기"><span>${esc(B.name)}</span>${PEN}</button></div>`;
  if(dk==='pit'){
    const pk=pcKey(B),Q=PCARDS[pk];
    // 내 덱에 든 것(투수 카드 1장 → 구종과 장수)을 먼저, 고를 것(추천 구성·구종 12개)은 그 아래. 다른 투수 카드는 교체 창(SET.modal 'pcs')에서만
    return sw+`<section class="pcsel"><button class="bcw pcbig" data-act="pcs" aria-label="투수 ${Q.n} ${Q.hand==='L'?'좌투':'우투'} · 교체하기">${pitCard(pk)}</button><div class="pcinfo">${pcInfo(pk)}<button class="pcswap" data-act="pcs">투수 교체</button></div></section>
    <div class="ldiv"><span>구종 덱</span></div>
    <h2 class="sub">구종 ${B.pit.length}/${NPIT} · 구종 덱 ${B.pit.reduce((a,k)=>a+(B.pdeck[k]||0),0)}/${PDECK_N}장</h2>
    ${B.pit.length?`<div class="pcnt">${B.pit.map(k=>`<div><span>${PITCHES[k].n}</span><button data-act="pm" data-v="${k}"${B.pdeck[k]<=PMIN?' disabled':''} aria-label="${PITCHES[k].n} 한 장 빼기">−</button><b>${B.pdeck[k]}</b><button data-act="pp" data-v="${k}"${B.pdeck[k]>=PMAX||B.pit.reduce((a,x)=>a+B.pdeck[x],0)>=PDECK_N?' disabled':''} aria-label="${PITCHES[k].n} 한 장 넣기">+</button></div>`).join('')}</div>`:''}
    ${pdOk(B.pit,B.pdeck)?'<p class="okline">투수 구종 덱 완성</p>':'<p class="warn">구종 3~4개, 덱 10장을 맞춰 주세요.</p>'}
    <div class="ldiv"><span>구종 고르기</span></div>
    <p class="muted">흰 링은 타자에게 보이는 곳, 빨간 점은 실제 도착하는 곳이에요. 구종당 ${PMIN}~${PMAX}장. 많이 넣은 구종일수록 자주 손에 들어오지만, 타자도 노리기 쉬워요.</p>
    <div class="row">${PITCHERS.map((p,i)=>`<button class="chip2" data-act="bpp" data-v="${i}">${p.n}</button>`).join('')}</div>
    <div class="tiles">${Object.keys(PITCHES).map(k=>{const on=B.pit.includes(k);return`<button class="tile${on?' has':''}" data-act="bp" data-v="${k}"${!on&&B.pit.length>=NPIT?' disabled':''}>${on?`<span class="cnt">${B.pdeck[k]}</span>`:''}${pitchCard(k,null,B.hand)}</button>`}).join('')}</div>`;
  }
  const bv=SET.bv||'cards',sub=`<div class="seg3"><button class="${bv==='cards'?'on':''}" data-act="bv" data-v="cards">스윙 카드</button><button class="${bv==='order'?'on':''}" data-act="bv" data-v="order">선수 카드</button></div>`;
  if(bv==='order'){
    const lu=lineupOf(B),lp=posOf(B),used=new Set(lu.filter(Boolean)),gs=SET.gsel||null,emp=lu.filter(k=>!k).length;
    // 선수 목록 필터(역할군·좌우타)와 정렬(기본·이름·역할군·타순 먼저)
    const pc=SET.pcls||'all',pb=SET.pbat||'all',ps=SET.psrt==='bat'?'no':SET.psrt||'no',CO=Object.keys(CLS),nm=(a,b)=>PLAYERS[a].n.localeCompare(PLAYERS[b].n,'ko');
    const pks=Object.keys(PLAYERS).filter(k=>(pc==='all'||PLAYERS[k].c===pc)&&(pb==='all'||PLAYERS[k].bat===pb));
    pks.sort(ps==='name'?nm:ps==='cls'?(a,b)=>CO.indexOf(PLAYERS[a].c)-CO.indexOf(PLAYERS[b].c)||nm(a,b)
      :ps==='use'?(a,b)=>(used.has(a)?lu.indexOf(a):99)-(used.has(b)?lu.indexOf(b):99)||a.localeCompare(b):(a,b)=>a.localeCompare(b));
    // 왼쪽 타순: 카드를 1번부터 겹쳐 쌓아 위쪽 이름 띠만 보이게(맨 아래는 덱 상자가 가림). 누르면 상세 보기, 끌어다 놓으면 타순끼리 바뀜
    const stack=`<div class="lcol"><div class="lstack"><div class="lcards">${lu.map((k,i)=>{const P=k&&PLAYERS[k];return`<div class="lsi" style="--i:${i};z-index:${i+1}"><span class="lsn">${i+1}</span>${P?`<button class="bcw" data-act="pdet" data-v="${k}" data-drag="ord" data-dv="${i}" aria-label="${i+1}번 타자 ${P.n} · 상세 보기">${batCard(k)}</button>`:`<div class="lsemp" data-drag="ord" data-dv="${i}"><span>비어 있음</span></div>`}</div>`}).join('')}</div>
      <div class="lpouch" aria-hidden="true"><b>타순</b><span class="${emp?'red':''}">${emp?`빈칸 ${emp}`:'9명 완성'}</span><small>${esc(B.name)}</small></div></div></div>`;
    // 오른쪽 수비 위치: 작은 카드. 가운데는 투수 자리, 지명타자는 아래 줄. 두 칸을 차례로 누르거나 끌어다 놓으면 바뀜
    const cell=p=>{if(!p)return'<div class="lfc lfp bcw" aria-hidden="true">'+cardBack()+'<span class="lfpos">투수</span></div>';const i=lp.indexOf(p),k=lu[i],P=k&&PLAYERS[k];
      return`<button class="lfc bcw${p==='DH'?' dh':''}${gs===p?' on':''}" data-act="gsel" data-v="${p}" data-drag="pos" data-dv="${p}" aria-label="${POSN[p]} ${P?P.n:'비어 있음'}">${P?batCard(k):'<div class="lfemp"></div>'}<span class="lfpos">${p}</span></button>`};
    return sw+sub+`<section class="lued2">${stack}
    <div class="lfield">${['LF','CF','RF','SS',null,'2B','3B','C','1B','DH'].map(cell).join('')}</div></section>
    <p class="muted lhint">카드를 누르면 특성·필살기를 보고 타순에 넣거나 뺄 수 있어요. 타순 카드는 끌어다 놓아 순서를 바꾸고, 수비 위치는 두 칸을 차례로 누르거나 끌어다 놓아 바꿔요.${emp?` <b class="red">빈 타순이 ${emp}칸 있어 덱이 미완성이에요. 9명을 모두 채워야 경기를 할 수 있어요.</b>`:''}</p>
    ${SET.lmsg?`<p class="toast">${SET.lmsg}</p>`:''}
    <div class="ldiv"><span>선수 목록</span></div>
    ${(()=>{const o=(v,cur,l)=>`<option value="${v}"${v===cur?' selected':''}>${l}</option>`;
      return`<div class="fbar"><label>역할군 <select data-chg="pcls">${o('all',pc,'전체')}${Object.entries(CLS).map(([c,C])=>o(c,pc,C.n)).join('')}</select></label>
      <label>타석 <select data-chg="pbat">${o('all',pb,'전체')}${o('좌',pb,'좌타')}${o('우',pb,'우타')}</select></label>
      <label>정렬 <select data-chg="psrt">${o('no',ps,'기본')}${o('name',ps,'이름')}${o('cls',ps,'역할군')}${o('use',ps,'타순 먼저')}</select></label></div>`})()}
    ${pks.length?'':'<p class="muted">조건에 맞는 선수가 없어요.</p>'}
    <div class="ppool cards">${pks.map(k=>`<button class="bcw${used.has(k)?' used':''}" data-act="pdet" data-v="${k}" aria-label="${PLAYERS[k].n} ${CLS[PLAYERS[k].c].n} ${PLAYERS[k].bat}타${used.has(k)?` · ${lu.indexOf(k)+1}번 타자`:''} · 상세 보기">${batCard(k)}${used.has(k)?`<span class="usedtag">${lu.indexOf(k)+1}번 타자</span>`:''}</button>`).join('')}</div>
    <div class="clsbox">${Object.entries(CLS).map(([c,C])=>`<p class="cb-${c}"><span class="cls cls-${c}">${C.n}</span> 타격: ${kwFmt(C.bat)} 수비: ${C.def}${kwNote(C.bat)}</p>`).join('')}</div>
    <p class="muted">카드 아래 오른쪽이 역할군, 왼쪽 그림이 좌/우타(채워진 쪽 타석에 섬)예요. 개별 특성은 타석에 있는 동안 늘 적용되고(주자일 때 적용되는 특성도 있음), 필살기는 공격 중 기세가 차면 쓸 수 있어요.</p>`;
  }
  const n=deckN(B.deck),cst=deckC(B.deck),flt=SET.flt||'all',srt=SET.srt||'cost';
  const inDeck=Object.keys(B.deck).sort((a,b)=>CARDS[a].c-CARDS[b].c||a.localeCompare(b));
  let list=BUILD_CARDS.filter(k=>flt==='all'||(flt==='own'?OWNED(k):!OWNED(k)));
  const pw=k=>{const x=cellsOf(k);return x.d*10+x.l};
  list.sort(srt==='cost'?(a,b)=>CARDS[a].c-CARDS[b].c||pw(b)-pw(a):srt==='power'?(a,b)=>pw(b)-pw(a)||CARDS[a].c-CARDS[b].c:(a,b)=>CARDS[a].n.localeCompare(CARDS[b].n,'ko'));
  return sw+sub+`<section class="mydeck"><div class="mdhd"><b>내 덱 ${n}/${DECK_N}장</b><span class="${cst>DECK_COST?'red':''}">비용 ${cst}/${DECK_COST}</span></div>
    <div class="dgrid">${(()=>{const one=inDeck.flatMap(k=>Array(B.deck[k]).fill(k));return Array.from({length:DECK_N},(_,i)=>{const k=one[i];return k?`<button class="dcard" data-act="dm" data-v="${k}" aria-label="${CARDS[k].n} 한 장 빼기">${mini(k,'min(2.2vw,9px)')}<b>${CARDS[k].n}</b></button>`:'<span class="dslot"></span>'}).join('')})()}</div>
    <p class="muted mdtip">카드 모양은 우타자 기준이에요. 좌타자는 좌우가 뒤집혀요. 덱 카드를 누르면 빠져요.${n===DECK_N&&cst<=DECK_COST?(luFull(B)?' <span class="okline">덱 완성</span>':' <span class="okline">스윙 카드 완성</span> <b class="red">선수 카드에서 타순 9명을 채워야 덱이 완성돼요.</b>'):''}</p></section>
  <div class="fbar"><label>필터 <select data-chg="flt"><option value="all"${flt==='all'?' selected':''}>전체</option><option value="own"${flt==='own'?' selected':''}>보유</option><option value="not"${flt==='not'?' selected':''}>미보유</option></select></label>
    <label>정렬 <select data-chg="srt"><option value="cost"${srt==='cost'?' selected':''}>비용</option><option value="power"${srt==='power'?' selected':''}>파워(진한 칸)</option><option value="name"${srt==='name'?' selected':''}>이름</option></select></label>
    <button class="chip2" data-act="presets">추천 덱</button></div>
  ${SET.pre?`<div class="row">${Object.entries(BATTERS).map(([k,b])=>`<button class="chip2" data-act="bdp" data-v="${k}">${b.n}</button>`).join('')}<button class="chip2" data-act="bdc">비우기</button></div>`:''}
  ${SET.msg?`<p class="toast">${SET.msg}</p>`:''}
  <div class="tiles coll">${list.length?list.map(k=>{const C=CARDS[k],m=B.deck[k]||0;return`<button class="tile${m?' has':''}${m>=MAX_COPY?' full':''}${SET.info===k?' sel':''}" data-act="dpl" data-v="${k}"><span class="cost">${C.c}</span>${m?`<span class="cnt">${m}</span>`:''}${mini(k,11)}<b>${C.n}</b></button>`}).join(''):'<p class="muted">미보유 카드가 없어요. 지금은 모든 카드를 쓸 수 있어요.</p>'}</div>`;
}
function shopTab(){
  return`<h2 class="sub">상점</h2><p class="muted">카드팩은 준비 중이에요.</p>
  <div class="shopgrid">${[['기본 카드팩','스윙 카드 3장','골드 500'],['프리미엄 카드팩','스윙 카드 5장 · 희귀 1장 확정','다이아 100']].map(([a,b,c])=>`<div class="shopit"><div class="pack"></div><b>${a}</b><span>${b}</span><button disabled>${c}</button></div>`).join('')}</div>
  <h2 class="sub">선수 스킨</h2><p class="muted">선수 말에 역할군 장식을 더해요. 한 번에 하나만 적용되고, 적용 중인 스킨을 다시 누르면 해제돼요.</p>
  ${SET.msg&&SET.tab==='shop'?`<p class="toast">${SET.msg}</p>`:''}
  <div class="shopgrid">${Object.entries(SKINS).map(([k,S])=>{const own=SKIN.own.includes(k),on=SKIN.on===k;
    return`<div class="shopit skin${on?' on':''}">${skinPrev(k)}<b>${S.n}</b><span>${S.d}</span><button data-act="skin" data-v="${k}"${on?' class="on"':''}>${on?'적용 중 · 해제':own?'적용':`<i class="cd"></i> 다이아 ${S.price}`}</button></div>`}).join('')}</div>
  <h2 class="sub">외형</h2><div class="shopgrid">${['배트','유니폼','구장','카드 테두리'].map(a=>`<div class="shopit sm"><b>${a}</b><span>준비 중</span></div>`).join('')}</div>`;
}
// 스킨 미리보기: 원정 팀 말 네 개(제트·레이저·캐논·드릴)를 그 스킨으로
function skinPrev(m){const on=SKIN.on;SKIN.on=m;const c={H0:70,f:60,h:0,d:0},R=['jet','laser','cannon','drill'];
  try{return`<svg class="skp" viewBox="0 0 200 96" aria-hidden="true">${R.map((r,i)=>fig((28+i*48-200)/60,1,c,TCOL[0],CLS[r].n,'',null,null,r)).join('')}</svg>`}finally{SKIN.on=on}}
function socTab(){
  return`<h2 class="sub">친구와 대전</h2><p class="muted">방 코드로 친구와 실시간 대전을 해요.</p>
  <div class="btns" style="justify-content:flex-start"><button class="pri" data-act="online">실시간 대전 열기</button></div>
  <h2 class="sub">기록</h2><div class="ph">전적, 통계, 하이라이트는 계정 연동 후 제공할 예정이에요.</div>`;
}
function setTab(){
  return`<h2 class="sub">설정</h2>
  <div class="setlist"><button data-act="rules" aria-expanded="${!!SET.rules}"><span>게임 규칙</span><i>${SET.rules?'접기':'보기'}</i></button>
  ${SET.rules?`<div class="rulesbox rules">${$('rulesSrc').innerHTML}</div>`:''}
  <button data-act="auto"><span>결과 자동 넘기기</span><i>${autoOn()?'켜짐':'꺼짐'}</i></button>
  <button data-act="sfx"><span>효과음</span><i>${SND.on.sfx?'켜짐':'꺼짐'}</i></button>
  <button data-act="lefty"><span>왼손잡이 모드</span><i>${PREF.lefty?'켜짐 (버튼 왼쪽)':'꺼짐'}</i></button>
  <button data-act="stlkeep"><span>도루 유지하기</span><i>${PREF.stealKeep?'켜짐 (타석이 바뀌어도 도루 ON)':'꺼짐'}</i></button>
  <button data-act="gl" aria-pressed="${GL3.want}"><span>3D 경기장 <small>시험판</small></span><i>${GL3.want?'켜짐':'꺼짐'}</i></button>
  <button data-act="theme"><span>화면 테마</span><i>${THEME()==='dark'?'다크 (이전 색감)':'라이트'}</i></button>
  <button data-act="resetdeck"><span>내 덱 기본값으로</span><i>초기화</i></button></div>
  <p class="ver">버전 ${VER}</p>`;
}
function modalHtml(){
  if(SET.step==='wait'){
    const P=NET.peer&&NET.peer.presence,rd=P&&P.ready;
    return`<div class="hmodal"><div class="hbox"><h2>대기실</h2><p class="muted">방 코드</p><p class="roomcode">${esc(NET.code)}</p>
    <p class="muted">친구에게 이 코드를 알려주세요. 나는 <b>${TEAM[NET.me]}</b>팀이에요.</p>
    <ul class="plist"><li><span class="dot on"></span>나 · 준비 완료</li><li><span class="dot${P?' on':''}"></span>상대 · ${!P?'아직 안 들어왔어요':rd?'준비 완료':'준비 중'}</li></ul>
    <p class="wait"><span class="dot"></span>${!P?'상대를 기다리는 중…':rd?'곧 시작해요…':'상대가 준비되면 바로 시작해요'}</p>
    <p class="muted">연결 상태: ${NET.room&&NET.room.connected&&NET.room.connected()?'연결됨':'연결 중'} · 이 방에 열린 화면 ${NET.n||1}개</p>
    <div class="btns"><button data-act="leave">나가기</button></div></div></div>`}
  if(SET.modal==='deck'){const kd=SET.mk==='b'?'b':'p',cur=kd==='p'?decks().pcur:decks().bcur,ok=kd==='p'?pOk:bOk,sm=d=>kd==='p'?`${PCARDS[pcKey(d)].n} · `+(d.pit.map(k=>PITCHES[k].n).join(' · ')||'구종 없음'):(Object.keys(d.deck).map(k=>CARDS[k].n).join(' · ')||'카드 없음');
    return`<div class="hmodal" data-act="close"><div class="hbox"><h2>${kd==='p'?'투수':'타자'} 덱 선택</h2><div class="dpick">${decks()[kd].map((d,i)=>`<button class="${cur===i?'on':''}" data-act="pickdeck" data-v="${i}"><span class="no">${i+1}</span><span class="nm"><b>${esc(d.name)}</b><small>${esc(sm(d))}</small></span>${ok(d)?'':'<em>미완성</em>'}</button>`).join('')}</div><div class="btns"><button data-act="editdeck">덱 편집</button><button class="pri" data-act="close">확인</button></div></div></div>`}
  if(SET.modal==='pdet'&&PLAYERS[SET.pk]){const k=SET.pk,P=PLAYERS[k],C=CLS[P.c],lu=lineupOf(myBt()),i=lu.indexOf(k),full=!lu.includes(null)&&lu.every(Boolean);
    return`<div class="hmodal" data-act="close"><div class="hbox pdet" role="dialog" aria-label="${P.n} 상세 보기">
      <div class="pdtop"><div class="bcw">${batCard(k)}</div><div class="pdhd"><h2>${P.n}</h2><p>${clsTag(k)} ${P.bat}타${pX(k)==='twin'?' (스위치 히터)':''}</p>${i>=0?`<p>${i+1}번 타자 · ${posOf(myBt())[i]}</p>`:''}</div></div>
      <div class="pdsec"><h3>역할군 [${C.n}]</h3><p>타격: ${kwFmt(C.bat)}<br>수비: ${C.def}</p></div>
      <div class="pdsec"><h3>특성 [${P.tr}]</h3><p>${kwFmt(P.td)}</p></div>
      <div class="pdsec"><h3>필살기 [${P.sp}]</h3><p>${kwFmt(P.sd)}</p>${kwNote(C.bat+' '+P.td+' '+P.sd)}</div>
      <div class="btns"><button data-act="close">닫기</button><button class="pri" data-act="ladd" data-v="${k}"${i<0&&full?' disabled title="타순이 가득 찼어요"':''}>${i>=0?'타순에서 빼기':i<0&&full?'타순이 가득 참':'타순에 넣기'}</button></div></div></div>`}
  // 투수 교체 창: 카드를 누르면 아래에 설명, '교체'를 눌러야 바뀜
  if(SET.modal==='pcs'){const cur=pcKey(myP()),k=PCARDS[SET.pcv]?SET.pcv:cur;
    return`<div class="hmodal" data-act="close"><div class="hbox pcs${SET.pcmv?' still':''}" role="dialog" aria-label="투수 교체"><h2>투수 교체</h2>
      <div class="ppool cards pcpool">${Object.keys(PCARDS).map(q=>`<button class="bcw${q===k?' on':''}" data-act="pcv" data-v="${q}" aria-pressed="${q===k}" aria-label="${PCARDS[q].n} ${PCARDS[q].hand==='L'?'좌투':'우투'}${q===cur?' · 지금 투수':''}">${pitCard(q)}${q===cur?'<span class="usedtag">사용 중</span>':''}</button>`).join('')}</div>
      <div class="pcinfo">${pcInfo(k)}</div>
      <div class="btns"><button data-act="close">닫기</button><button class="pri" data-act="ppk" data-v="${k}"${k===cur?' disabled':''}>${k===cur?'지금 투수':'이 투수로 교체'}</button></div></div></div>`}
  if(SET.modal==='mis')return`<div class="hmodal" data-act="close"><div class="hbox"><h2>미션</h2>
    <ul class="mislist">${[['AI 대전 1승','0 / 1'],['안타 5개','0 / 5'],['삼진 3개 잡기','0 / 3']].map(([a,b])=>`<li><span>${a}</span><b>${b}</b></li>`).join('')}</ul>
    <p class="muted">미션 진행과 보상은 준비 중이에요.</p><div class="btns"><button data-act="close">닫기</button></div></div></div>`;
  if(SET.modal==='mode'){
    const ai=SET.mode==='ai';
    return`<div class="hmodal" data-act="close"><div class="hbox"><h2>게임 모드</h2>
    <div class="modes">${[['ai','AI 대전','AI와 한 경기'],['online','실시간 대전','방 코드로 친구와']].map(([v,n,d])=>`<button class="mode${SET.mode===v?' on':''}" data-act="mode" data-v="${v}"><b>${n}</b><span>${d}</span></button>`).join('')}</div>
    ${ai?`<p class="lbl">내 팀</p><div class="seg s3">${[['away','▲ 원정'],['rand','무작위'],['home','▼ 홈']].map(([v,n])=>`<button class="${SET.side===v?'on':''}" data-act="side" data-v="${v}">${n}</button>`).join('')}</div><p class="muted" style="margin-top:-10px;word-break:keep-all">원정은 초에 먼저 공격, 홈은 말에 공격해요. 경기는 3이닝이에요.</p>
    <div class="btns"><button class="pri" data-act="close">확인</button></div>`:`
    <div class="lobby"><div><h3 class="sub">방 만들기</h3><p class="muted">방장은 원정팀이에요. 경기는 3이닝이에요.</p>
      <button class="pri" data-act="host"${NET.status==='busy'?' disabled':''}>방 만들기</button></div>
    <div><h3 class="sub">코드로 입장</h3><p class="muted">친구가 알려준 4글자 코드를 넣으세요. 입장하면 홈팀이에요.</p>
      <input id="code" class="code" maxlength="4" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="예: k7m2" aria-label="방 코드" value="${SET.code||''}">
      <button class="pri" data-act="join"${NET.status==='busy'?' disabled':''}>입장</button></div></div>
    ${window.claude&&window.claude.use?'':'<p class="warn"><b>와이파이를 권장해요.</b> 모바일 데이터(LTE·5G)에서는 두 폰이 서로 연결되지 않을 수 있어요.</p>'}
    ${SET.msg?`<p class="red">${esc(SET.msg)}</p>`:''}${NET.status==='busy'?'<p class="wait"><span class="dot"></span>연결하는 중…</p>':''}
    <p class="muted">내 덱으로 바로 들어가요. 경기 중에 새로고침하거나 나가면 그 경기는 이어갈 수 없어요.</p>
    <div class="btns"><button data-act="close">닫기</button></div>`}
    </div></div>`}
  return'';
}
function setupAct(a,v,ev,el){
  const B=my(),P=myP(),T=myBt(),kd=(SET.dk||'bat')==='pit'?'p':'b';
  if(a==='close'){if(el&&el.classList.contains('hmodal')&&ev.target.closest('.hbox'))return;SET.modal=null;SET.msg=''}
  else if(a==='tab'){if(SET.tab!==v)SFX.tab();SET.tab=v;SET.modal=null;SET.info=null;SET.msg='';scrollTo(0,0)}
  else if(a==='mispanel')SET.modal='mis';
  else if(a==='modepanel')SET.modal='mode';
  else if(a==='online'){SET.mode='online';SET.modal='mode';saveSet()}
  else if(a==='mode'){SET.mode=v;SET.msg='';saveSet()}
  else if(a==='rules')SET.rules=!SET.rules;
  else if(a==='side'){SET.side=v;saveSet()}
  else if(a==='dk'){SET.dk=v;SET.info=null;SET.msg=''}
  else if(a==='presets')SET.pre=!SET.pre;
  else if(a==='pcs'){SET.modal='pcs';SET.pcv=null;SET.pcmv=0}
  else if(a==='pcv'&&PCARDS[v]){SET.pcv=v;SET.pcmv=1}
  else if(a==='ppk'&&PCARDS[v]){P.pk=v;P.hand=PCARDS[v].hand;saveMy();SET.modal=null}
  else if(a==='skin'){const S=SKINS[v];
    // 처음 누르면 구매하고 바로 적용, 가진 스킨은 적용, 적용 중인 스킨은 해제. 한 번에 하나만 적용
    if(S&&SKIN.on===v){SKIN.on=null;SET.msg=`[${S.n}] 해제했어요.`;skinSave()}
    else if(S){if(SKIN.own.includes(v)){SKIN.on=v;SET.msg=`[${S.n}] 적용했어요.`}
      else if(PROF.dia<S.price)SET.msg='다이아가 부족해요.';
      else{PROF.dia-=S.price;SKIN.own.push(v);SKIN.on=v;SET.msg=`[${S.n}] 구매 완료 · 적용했어요.`}
      skinSave()}}
  else if(a==='bv'){SET.bv=v;SET.gsel=null;SET.lmsg=''}
  else if(a==='lout'){const lu=[...lineupOf(T)];lu[+v]=null;T.lineup=lu;saveMy();SET.lmsg=''}
  else if(a==='pdet'){SET.modal='pdet';SET.pk=v}
  else if(a==='ladd'){const lu=[...lineupOf(T)],j=lu.indexOf(v);SET.lmsg='';if(SET.modal==='pdet')SET.modal=null;
    if(j>=0)lu[j]=null;else{const i=lu.findIndex(k=>!k);if(i<0)SET.lmsg='타순이 가득 찼어요. 타순에서 선수를 먼저 빼 주세요.';else lu[i]=v}
    T.lineup=lu;saveMy()}
  else if(a==='gsel'){if(!SET.gsel||SET.gsel===v)SET.gsel=SET.gsel===v?null:v;else{luSwap('pos',SET.gsel,v);SET.gsel=null}}
  else if(a==='resetdeck'){if(confirm(`지금 선택된 투수 덱(${P.name})과 타자 덱(${T.name})을 기본값으로 되돌릴까요? 되돌릴 수 없어요.`)){const z=blank();Object.assign(P,pPart(z,P.name));Object.assign(T,bPart(z,T.name));saveMy()}}
  else if(a==='auto'){try{localStorage.setItem('sbb-auto',autoOn()?'0':'1')}catch(e){}}
  else if(a==='sfx'||a==='bgm')sndSet(a);
  else if(a==='stlkeep'){PREF.stealKeep=!PREF.stealKeep;try{localStorage.setItem('sbb-stlkeep',PREF.stealKeep?'1':'0')}catch(e){}}
  else if(a==='lefty'){PREF.lefty=!PREF.lefty;try{localStorage.setItem('sbb-lefty',PREF.lefty?'1':'0')}catch(e){}}
  else if(a==='gl')glSet(!GL3.want);
  else if(a==='theme'){const d=THEME()!=='dark';if(d)document.documentElement.dataset.theme='dark';else delete document.documentElement.dataset.theme;try{localStorage.setItem('sbb-theme',d?'dark':'light')}catch(e){}}
  else if(a==='slot'){decks()[kd+'cur']=+v;saveMy();SET.info=null;SET.msg=''}
  else if(a==='pickdeck'){decks()[(SET.mk==='b'?'b':'p')+'cur']=+v;saveMy();SET.modal=null}
  else if(a==='deckpanel'){SET.modal='deck';SET.mk=v==='b'?'b':'p'}
  else if(a==='editdeck'){SET.tab='deck';if(SET.modal==='deck')SET.dk=SET.mk==='b'?'bat':'pit';SET.modal=null;SET.info=null;SET.msg=''}
  else if(a==='rename'){const D=kd==='p'?P:T,n=prompt(kd==='p'?'투수 덱 이름':'타자 덱 이름',D.name);if(n!=null&&n.trim()){D.name=n.trim().slice(0,12);saveMy()}}
  else if(a==='playball'){SFX.playball();
    // 미완성이면 덱 화면으로: 투수 덱 → 스윙 카드 → 선수 카드(타순) 순서로 문제 있는 곳을 보여 줌
    if(!buildOk(B)){SET.tab='deck';SET.dk=pOk(P)?'bat':'pit';if(pOk(P))SET.bv=!bOk({...T,lineup:null})?'cards':!luFull(T)?'order':SET.bv;if(pOk(P)&&!luFull(T))SET.lmsg='타순 9명을 모두 채워야 경기를 할 수 있어요.';render();return}
    if(SET.mode==='online'){SET.modal='mode'}
    else{SET.modal=null;newGame('ai',GAME_INN,[B,randB()]);scrollTo(0,0);return}
  }
  else if(a==='leave'){netLeave();SET.step='home';SET.modal='mode'}
  else if(a==='host'){if(!buildOk(B)){SET.msg='먼저 덱을 완성해 주세요.';render();return}SET.msg='';netEnter(Array.from({length:4},()=>'abcdefghjkmnpqrstuvwxyz23456789'[Math.random()*31|0]).join(''),0);return}
  else if(a==='join'){if(!buildOk(B)){SET.msg='먼저 덱을 완성해 주세요.';render();return}SET.msg='';const c=(($('code')||{}).value||'').trim().toLowerCase();SET.code=c;if(!/^[a-z0-9]{4}$/.test(c)){SET.msg='코드는 영문 소문자·숫자 4글자예요.';render();return}netEnter(c,1);return}
  else if(a==='bp'){const B=P;if(B.pit.includes(v)){B.pit=B.pit.filter(x=>x!==v);delete B.pdeck[v];if(B.pit.length>=NMIN)B.pdeck=evenPD(B.pit)}else if(B.pit.length<NPIT){B.pit=[...B.pit,v];if(B.pit.length>=NMIN)B.pdeck=evenPD(B.pit);else B.pdeck[v]=PMIN}saveMy()}
  else if(a==='bpp'){P.pit=[...PITCHERS[+v].p];P.pdeck=presetPD(PITCHERS[+v]);saveMy()}
  else if(a==='pm'&&P.pdeck[v]>PMIN){P.pdeck[v]--;saveMy()}
  else if(a==='pp'&&P.pdeck[v]<PMAX&&P.pit.reduce((x,k)=>x+P.pdeck[k],0)<PDECK_N){P.pdeck[v]++;saveMy()}
  else if(a==='bdp'){T.deck={...BATTERS[v].d};saveMy()}
  else if(a==='bdc'){T.deck={};saveMy()}
  else if(a==='dpl'){const B=T;SET.info=v;SET.msg='';const m=B.deck[v]||0;if(m>=MAX_COPY)SET.msg=`같은 카드는 ${MAX_COPY}장까지예요.`;else if(deckN(B.deck)>=DECK_N)SET.msg=`덱이 가득 찼어요(${DECK_N}장). 위에서 빼고 넣으세요.`;else if(deckC(B.deck)+CARDS[v].c>DECK_COST)SET.msg=`비용이 넘쳐요(${DECK_COST}까지).`;else{B.deck[v]=m+1;saveMy()}}
  else if(a==='dm'){SET.info=v;SET.msg='';T.deck[v]--;if(!T.deck[v])delete T.deck[v];saveMy()}
  render();
}

