// 경기 진행 규칙: 체력·기세·필살기·견제·타석/투구/판정 흐름
// ── 체력: 경기 시작 때 STA_MAX, 다시 마운드에 오를 때마다 REST 회복. 7 이상 정상, 3~6 지침, 0~2 한계
// 연장: 정규 이닝 뒤 동점이면 최대 1회(1이닝 경기)·2회(3·5이닝)·3회(9이닝)까지. 그래도 동점이면 무승부
const EXTRA=n=>n>=9?3:n>=3?2:1, lastInn=()=>G.inn+EXTRA(G.inn);
const STA_MAX=12, REST=4;
// 타석이 타자 아웃으로 끝나면 회복: 아웃 1개 +3, 병살(아웃 2개 이상) +5. 출루하면 회복 없음. 견제사는 세지 않음
const OUT_REC=[0,3,5,5];
// 마운드 방문: 구종 덱 전체를 다시 섞고 손패 4장을 새로 뽑음
function doVisit(t){G.visit[t]=0;initP(t);pDraw(t);G.pc[t].newN=G.pc[t].hand.length;G.pseq=(G.pseq||0)+1;G.prev=null;G.msg=`${TEAM[t]} 마운드 방문 · 구종 덱을 다시 섞음`}
const stgOf=s=>s>=7?0:s>=3?1:2, STG=['정상','지침','한계'];
const shrink=v=>Math.abs(v)===2?Math.sign(v):v;
// 좌투는 옆 무브먼트 방향이 반대
const curPH=()=>G&&G.phand?G.phand[pt()]:'R';
const baseMv=(k,hd)=>{const P=PITCHES[k];return{up:P.up,arm:(hd||curPH())==='L'?-P.arm:P.arm}};
// 한계(stg 2)에서만 움직임 2칸 → 1칸. 지침(stg 1)은 타자가 [간파](commitPitch)
const effMv=(k,stg,hd)=>{const P=baseMv(k,hd);return stg>=2?{up:shrink(P.up),arm:shrink(P.arm)}:P};
const curStg=()=>G?stgOf(G.sta[pt()]):0;
const mvOf=k=>effMv(k,curStg());
const shownOf=p=>{const e=p.e||mvOf(p.pk);return{r:p.r-e.up,c:p.c-e.arm}};
const pitchCost=pk=>1+(G.prev&&Math.abs(PITCHES[pk].t-PITCHES[G.prev.pk].t)===2?1:0);
// ── 기세와 필살기: 팀마다 기세 5칸. 가득 차면 수비 때는 투수 필살기, 공격 때는 타자 필살기를 한 번 쓸 수 있음
const MO_NEED=10,MO_MAX=25; // 기세: 수비 때 아웃 1개 = +1, 공격 때 출루 1번 = +1. 필살기 한 번에 10 소모, 최대 25까지 모아 둠
const SP={rise:{n:'라이징 패스트볼',d:'실제 공이 후보 칸보다 한 칸 위로 솟아오름'},win:{n:'위닝샷',d:'맞혀도 앞으로 못 보내는 공 (타격 결과 −2)'}};
// ── 타자 필살기: 선수마다 하나(PLAYERS의 sp·sd). 지금 쓸 수 있는 것 = 타석 타자의 필살기(조건 충족 시) + 주자 플래시의 번개처럼
// G.bsa: 이번 타석에 켜진 필살기. hawk·val·maxim·hermes는 다음 스윙 한 번, 나머지는 타석 끝까지. luca는 이번 공(pend.eye)
const flashOn=()=>G.bases.some(k=>pX(k)==='flash');
function bspOpts(){
  if(!G||G.phase!=='bat'||!G.pend||G.mo[bt()]<MO_NEED)return[];
  const A=G.bsa,k=batKey(),x=pX(k),run=G.bases.some(Boolean),o=[];
  const ok={hawk:run,clark:!A.clarkUsed,julio:1,leon:G.balls===3&&G.strikes===2,val:1,maxim:1,dom:!G.log.length,noah:run,hermes:1,luca:!G.pend.eye,hein:1}[x];
  if(ok&&!A[x])o.push(k);
  const f=G.bases.find(b=>pX(b)==='flash');if(f&&!A.flash)o.push(f);
  return o;
}
function useBsp(k){const x=pX(k);if(x==='luca')G.pend.eye=true;else G.bsa[x]=1;G.pend.bsp=k;G.mo[bt()]-=MO_NEED}
// ── 도루 지시(공격 팀마다 G.stl[t] = {on, keep}): 켜면 매 공(볼·스트라이크)마다 1·2루 주자가 모두 [도루](3루 주자는 안 뜀)
// 타석이 바뀌면 꺼짐. keep(설정 '도루 유지하기'를 켠 채 누른 경우)이면 계속 켜진 채로. keep은 행동(act)에 실어 온라인 상대와 맞춤
const stlOf=t=>(G.stl=G.stl||[{on:0,keep:0},{on:0,keep:0}])[t];
const canSteal=()=>!!G&&G.phase==='bat'&&!!G.pend&&!G.over&&!!((G.bases[1]&&!G.bases[2])||(G.bases[0]&&!G.bases[1])); // 앞 베이스가 비어 뛸 수 있는 주자가 있을 때(1·2루면 2루 주자부터)
// ── 특성 켜기·끄기: TR_TOG에 등록된 특성(pX 키 → 기본값)만 버튼이 생김. 지금은 쓰는 선수 없음
// G.trSw[선수 키] = 켜짐 여부(없으면 TR_TOG 기본값). 공격 팀의 타자·주자 중 해당 선수가 있을 때 타격 단계에서 바꿀 수 있음
const TR_TOG={};
const trOn=k=>{const s=G.trSw&&G.trSw[k];return s==null?!!TR_TOG[pX(k)]:s};
const trTogOpts=()=>!G||G.phase!=='bat'||!G.pend||G.over?[]:[batKey(),...G.bases].filter((k,i,a)=>k&&a.indexOf(k)===i&&pX(k) in TR_TOG);
const DOM_WIN=10; // 커트, 커트! 승리 조건(빗맞음 수)
const BSP_ON=['hawk','clark','julio','leon','val','maxim','dom','noah','hermes','hein','flash'];
function gain(t,n,why,R){if(n<=0||G.mo[t]>=MO_MAX)return;G.mo[t]=Math.min(MO_MAX,G.mo[t]+n);const s=`${TEAM[t]} 기세 +${n} (${why})`;if(R)(R.mo=R.mo||[]).push(s);else G.msg=(G.msg?G.msg+' · ':'')+s}
// 투수 덱 상태: 반 이닝마다 섞어서 3장 들고 시작, 매 투구 직전에 1장 뽑아 4장 중에서 고름
// 견제: 손패 한 장을 버리고(타자에게 공개) 이번 공 주자 리드를 없앤다. 버린 만큼 손패는 이닝 끝까지 줄어든 채
function doPick(t,i){
  const p=G.pc[t],k=p.hand.splice(i,1)[0];if(!k)return;p.disc.push(k);G.nolead=1;
  // 플래시가 있으면 플래시 쪽으로(여러 번 견제 가능)
  const fi=G.bases.findIndex(x=>pX(x)==='flash'),b=fi>=0?fi+1:G.bases[0]?1:G.bases[1]?2:3,out=rnd()<PICK_OUT;
  // 견제 연출(화면 전용): 판정 전 주자 상태와 수비 팀을 기억해 두면 다음 그리기 때 재생
  G.pickFx={b,out,b0:[...G.bases],ft:t,o0:G.outs,s0:[...G.score]};
  recAB({pick:1,b,out,pk:k});
  if(out){G.bases[b-1]=0;G.outs++;G.o0++;G.msg=`견제사! ${b}루 주자 아웃 · 버린 공 ${PITCHES[k].n}`;if(G.outs>=3){
    // 견제사로 3아웃: 바로 이닝을 넘기지 않고 결과 화면(견제 연출 → '공수 교대' 버튼). 넘기는 건 next()
    G.res={pick:1,pk:k,b,end:'견제사',steps:[`견제 · ${b}루 주자 아웃 (버린 공 ${PITCHES[k].n})`,'3아웃 · 공수 교대'],fx:{...G.pickFx}};G.pend=null;G.phase='result';return}}
  else G.msg=`견제 · 주자 리드 없음 · 버린 공 ${PITCHES[k].n}`;
}
function initP(t){const d=[];for(const[k,n] of Object.entries(G.pdeck[t]))for(let i=0;i<n;i++)d.push(k);G.pc[t]={draw:shuffle(d),hand:[],disc:[],fresh:1};for(let i=0;i<3;i++)pDraw(t)}
function pDraw(t){const p=G.pc[t];if(!p.draw.length){p.draw=shuffle(p.disc);p.disc=[]}if(p.draw.length)p.hand.push(p.draw.pop())}
// 타자가 볼 때 아직 던질 수 있는 구종 = 최초 장수 − 버린 장수 > 0
const possible=t=>G.pit[t].filter(k=>G.pdeck[t][k]-G.pc[t].disc.filter(x=>x===k).length>0);
const effFor=(k,stg,sp)=>{const e=effMv(k,stg);return sp==='rise'?{up:e.up-1,arm:e.arm}:e};
function ghostsAll(p){if(p.eye)return[{k:p.pk,r:p.r,c:p.c,eye:1}];const s=shownOf(p),hd_=p.hide||[];return(p.poss||possible(pt())).filter(k=>!hd_.includes(k)).map(k=>{const e=effMv(k,p.stg);return{k,r:s.r+e.up,c:s.c+e.arm}})}
// 미션 판정(투구 시점): 직전 공과 이번 공으로 판단
function misHit(key,pk,r,c,e){
  const pv=G.prev;if(!pv)return false;
  if(key==='slow')return PITCHES[pv.pk].t===1&&PITCHES[pk].t===3;
  if(key==='hilo')return pv.r<=2&&r>=4;
  if(key==='tunnel'){const s={r:r-e.up,c:c-e.arm};return G.tun>=1&&pv.pk!==pk&&pv.s.r===s.r&&pv.s.c===s.c}
  return false;
}
function commitPitch(pk,r,c,sp){
  const t=pt(),stg=curStg(),poss=possible(t),un=poss.filter(k=>k!==pk),e=effFor(pk,stg,sp);
  // 타자가 스윙하기 전까지 보여줄 '던지기 전' 투수 상태
  G.pv={sta:G.sta[t],disc:G.pc[t].disc.slice(),hand:G.pc[t].hand.length,done:!!(G.mis&&G.mis.done)};
  // 정확한 눈(루카): 타석에서 처음 볼을 골라낸 바로 다음 공은 스트라이크인지 볼인지 보임
  const zk=pX(batKey())==='luca'&&G.balls===1&&G.log.length&&G.log[G.log.length-1].txt==='볼'?(inZ(r,c)?'S':'B'):null;
  G.pend={pk,r,c,e,stg,poss,zk,hide:[],cost:pitchCost(pk),sp:sp||null,pow:sp==='win'?2:0};
  // [간파]: 투수가 지침 이상이면 1번
  if(stg>=1)kanpa(G.pend,1);
  const hd_=G.pc[t].hand,i=hd_.indexOf(pk);if(i>=0)G.pc[t].disc.push(hd_.splice(i,1)[0]);
  G.sta[t]=Math.max(0,G.sta[t]-G.pend.cost);
  const M=G.mis;
  if(M&&M.pick&&!M.done&&misHit(M.pick,pk,r,c,e)){M.done=true;G.pend.mis=M.pick;
    if(M.pick==='slow')G.pend.pow+=1;else if(M.pick==='hilo')G.sta[t]=Math.min(STA_MAX,G.sta[t]+2)}
}
const ghostsOf=p=>ghostsAll(p);
// [간파] n: 이번 공이 아닌 구종 n개를 예상 후보에서 뺌(이미 빠진 것 제외)
function kanpa(p,n){const pool=p.poss.filter(k=>k!==p.pk&&!p.hide.includes(k));for(let i=0;i<n&&pool.length;i++)p.hide.push(pool.splice(rnd()*pool.length|0,1)[0])}
// [압박] n: 투수 체력 −n
function press(n){const t=pt();G.sta[t]=Math.max(0,G.sta[t]-n)}
// [보충] n: 다음 공에 카드를 n장 더 뽑음
function refill(n){G.extra=(G.extra||0)+n}
const valid=(pk,r,c,e)=>{const s=shownOf({pk,r,c,e});return inG(s.r,s.c)};
// 투수는 출발(타자에게 보이는) 칸을 누름 → 도착 칸 = 출발 + 움직임
const arrOf=(sr,sc,e)=>({r:sr+e.up,c:sc+e.arm}), validS=(sr,sc,e)=>{const a=arrOf(sr,sc,e);return inG(sr,sc)&&inG(a.r,a.c)};
const mv=P=>(P.up?'↓'+P.up:'')+(P.arm>0?' →'+P.arm:P.arm<0?' ←'+(-P.arm):'')||'직선';
const height=r=>r<=2?'높은':r===3?'가운데':'낮은';
const near=(a,b)=>Math.max(Math.abs(a.r-b.r),Math.abs(a.c-b.c))<=1;
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
// 지금 타석의 타자가 좌타면 카드 모양을 좌우 반전
const lhb=()=>{if(!G||!G.lu)return false;const k=G.lu[bt()][G.li[bt()]%9];return!!(PLAYERS[k]&&PLAYERS[k].bat==='좌')};
const rhb=()=>{if(!G||!G.lu)return false;const k=G.lu[bt()][G.li[bt()]%9];return!!(PLAYERS[k]&&PLAYERS[k].bat==='우')};
const pat=k=>lhb()?CARDS[k].p.map(s=>[...s].reverse().join('')):CARDS[k].p;
function cover(k,sr,sc,ar,ac){const p=pat(k),y=ar-sr+1,x=ac-sc+1;if(y<0||y>2||x<0||x>2)return null;const ch=p[y][x];return ch==='.'?null:ch}
function mini(k,s=12,canon){const p=canon?CARDS[k].p:pat(k),u=typeof s==='number'?s+'px':s;return`<span class="mini" style="grid-template-columns:repeat(3,${u})">${p.join('').split('').map((ch,i)=>`<i class="${ch==='.'?'e':ch}${i===4?' ctr':''}" style="width:${u};height:${u}"></i>`).join('')}</span>`}
// 터널링: 이전 공 대비 이번 공의 타격 보정
function tunnel(pend){
  if(!G.prev)return{m:0,t:'타석 첫 공 · 보정 없음 (0)'};
  const Q=PITCHES[G.prev.pk],s=shownOf(pend),d=Math.abs(PITCHES[pend.pk].t-Q.t),x=pX(batKey());
  if(s.r!==G.prev.s.r||s.c!==G.prev.s.c){
    if(x==='val'&&!d)return{m:1,t:`이전 공(${Q.n})과 같은 구속 · [육감] 위치와 관계없이 +1`};
    return{m:0,t:'이전 공과 보이는 위치가 다름 · 보정 없음 (0)'}}
  if(!d)return{m:1,t:`이전 공(${Q.n})과 같은 위치·같은 구속 · 눈에 익음 (+1)`};
  if(d===1)return{m:0,t:`이전 공(${Q.n})과 같은 위치, 구속 1단계 차이 · 보정 없음 (0)`};
  if(cX(batKey())==='laser')return{m:0,t:`이전 공(${Q.n})과 같은 위치, 구속 2단계 차이 · [레이저] 흔들리지 않음 (0)`};
  return{m:-1,t:`이전 공(${Q.n})과 같은 위치, 구속 2단계 차이 · 타이밍 흔들림 (−1)`};
}

let G=null;
// 난수: AI 대전은 Math.random, 실시간 대전은 두 기기가 같은 씨앗으로 같은 난수를 쓰게 해서 경기가 똑같이 흘러가게 함
let rnd=Math.random;
const seeded=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const bt=()=>G.half, pt=()=>1-G.half;
const human=t=>G.mode==='online'?t===NET.me:t===(G.me||0);
// 타격 단계에서 화면을 보는 쪽이 투수가 아니면, 이번 투구로 바뀐 투수 정보(체력·덱·미션)는 숨긴다
const hideP=()=>G&&G.phase==='bat'&&G.pv&&!human(pt());
const seenSta=()=>hideP()?G.pv.sta:G.sta[pt()];
// 테마: 라이트(기본) / 다크(이전 색감)
const THEME=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
try{if(localStorage.getItem('sbb-theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}
const VER='2026.12.16-10';
const NET={room:null,code:null,me:0,peer:null,mine:[],ready:false,seed:0,status:''};

// AI 대전: B=[내 팀, AI 팀]. 내가 홈(말 공격)이면 순서를 바꿔 넣는다
function newGame(mode,inn,B,seed){
  let me=0;if(mode==='ai'){me=SET.side==='home'?1:SET.side==='rand'?(Math.random()<.5?0:1):0;if(me)B=[B[1],B[0]]}
  rnd=mode==='online'?seeded(seed):Math.random;
  G={mode,inn,nAct:0,pit:[B[0].pit,B[1].pit],pdeck:[B[0].pdeck,B[1].pdeck],pc:[null,null],deck:[B[0].deck,B[1].deck],phand:[B[0].hand==='L'?'L':'R',B[1].hand==='L'?'L':'R'],lu:[lineupOf(B[0]),lineupOf(B[1])],lpos:[posOf(B[0]),posOf(B[1])],inning:1,half:0,score:[0,0],outs:0,balls:0,strikes:0,bases:[0,0,0],bsa:{},win:null,li:[0,0],sta:[STA_MAX,STA_MAX],visit:[1,1],mo:[0,0],paHalf:0,hist:[],cur:null,phase:'pitch',pend:null,prev:null,draft:{},sel:{},bs:null,log:[],res:null,over:false,msg:'',me};
  initP(pt());startAB();
}
// 타석 기록(화면 전용): G.cur는 이번 타석, G.hist는 끝난 타석들. 판정에는 쓰지 않음
const recAB=e=>{if(G.cur)G.cur.ev.push(e)};
function startAB(){
  {const s=stlOf(bt());if(!s.keep)s.on=0}
  if(G.cur&&G.cur.ev.length)(G.hist=G.hist||[]).push(G.cur);
  G.cur={inn:G.inning,half:G.half,bk:batKey(),no:G.li[G.half]%9+1,ev:[]};
  const deck=[];
  for(const[k,n] of Object.entries(G.deck[bt()]))for(let i=0;i<n;i++)deck.push(k);
  G.bs={draw:shuffle(deck),hand:[],disc:[]};G.aiRec=[];
  for(let i=0;i<3;i++)drawCard();
  G.o0=G.outs;G.balls=G.strikes=0;G.log=[];G.bsa={};G.prev=null;G.skip=0;G.extra=0;G.foul2=0;G.tun=0;G.swung=0;
  const mk=shuffle(Object.keys(MISSIONS)).slice(0,2);G.mis={offer:mk,pick:G.mode==='ai'&&!human(pt())?mk[rnd()*2|0]:null,done:false};
  beginPitch();
}
// 타석 중 덱이 바닥나면 다시 섞지 않고 '안간힘'(진한 칸 1개) 카드만 계속 받는다. 도미니크(끈질김)는 '커트'
function drawCard(){const b=G.bs;b.hand.push(b.draw.length?b.draw.pop():pX(batKey())==='dom'?'CUT':'DOT')}
function beginPitch(){
  G.res=null;G.pend=null;G.nolead=0;G.draft={pk:null,r:null,c:null,sr:null,sc:null};G.phase='pitch';
  // 화면 연출용: 투구마다 진입 번호를 올리고, 이번에 새로 받은 구종 수를 기록(덱을 새로 꾸린 직후면 손패 전부)
  {const ph=G.pc[pt()],h0=ph.fresh?0:ph.hand.length;pDraw(pt());ph.newN=ph.hand.length-h0;ph.fresh=0;G.pseq=(G.pseq||0)+1}
  if(!human(pt())){if(G.mode==='online'){render();return netPump()}const hv=G.half,iv=G.inning;if(aiPitch()===false||G.half!==hv||G.inning!==iv){if(G&&G.phase==='result'&&!G.over)render();return}return toBat()}
  render();
}
function toBat(){
  const n0=G.bs.hand.length;
  // 헛스윙·루킹 스트라이크 다음 공은 뽑지 않음(손패가 비었으면 뽑음). [보충]만큼 더 뽑음
  const sk=G.skip&&G.bs.hand.length;G.skip=0;for(let i=(sk?0:1)+(G.extra||0);i>0;i--)drawCard();G.extra=0;
  // 화면 연출용: 이번 공에 새로 받은 카드 수(손패 맨 뒤). 타석 첫 공이면 손패 전부
  G.bs.newN=(G.log.length?0:n0)+G.bs.hand.length-n0;
  G.sel={ci:null,r:null,c:null};G.phase='bat';
  if(!human(bt())){if(G.mode==='online'){render();return netPump()}return resolve(aiBat())}
  render();
}

