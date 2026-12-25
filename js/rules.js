// 경기 진행 규칙: 체력·기세·필살기·견제·타석/투구/판정 흐름
// ── 경기는 GAME_INN(3)이닝 고정. 연장: 정규 이닝 뒤 동점이면 최대 2회까지, 그래도 동점이면 무승부
const GAME_INN=3;
const EXTRA=n=>n>=9?3:n>=3?2:1, lastInn=()=>G.inn+EXTRA(G.inn);
// 체력: 경기 시작 때 STA_MAX, 공수 교대 회복 없음(경기 내내 나눠 씀). 7 이상 정상, 3~6 지침, 0~2 한계
const STA_MAX=20;
// 타석이 타자 아웃으로 끝나면 회복: 아웃 1개 +3, 병살(아웃 2개 이상) +5. 출루하면 회복 없음. 견제사는 세지 않음
const OUT_REC=[0,3,5,5];
// 타임아웃(act 'visit'): 수비 이닝마다 한 번. 구종 덱 전체를 다시 섞고 손패를 새로 뽑음(3장, 3구종 덱은 4장)
function doVisit(t){G.visit[t]=0;initP(t);G.rev=[];pDraw(t);G.pc[t].newN=G.pc[t].hand.length;G.pseq=(G.pseq||0)+1;G.prev=null;G.msg=`${TEAM[t]} 타임아웃 · 구종 덱을 다시 섞음`}
const canVisit=()=>!!G&&G.phase==='pitch'&&!!G.visit[pt()]&&G.pc[pt()].disc.length>0
const stgOf=s=>s>=7?0:s>=3?1:2, STG=['정상','지침','한계'];
const shrink=v=>Math.abs(v)===2?Math.sign(v):v;
// 좌투는 옆 무브먼트 방향이 반대
const curPH=()=>G&&G.phand?G.phand[pt()]:'R';
// 움직임이 2칸인 구종(스핀 [회전력])
const bigMv=k=>Math.abs(PITCHES[k].up)===2||Math.abs(PITCHES[k].arm)===2;
const baseMv=(k,hd)=>{const P=PITCHES[k];return{up:P.up,arm:(hd||curPH())==='L'?-P.arm:P.arm}};
// 한계(stg 2)에서만 움직임 2칸 → 1칸(스핀 [회전력]은 그대로). 지침(stg 1)은 타자가 [간파](commitPitch)
const effMv=(k,stg,hd)=>{const P=baseMv(k,hd);return stg>=2&&ptX()!=='spin'?{up:shrink(P.up),arm:shrink(P.arm)}:P};
const curStg=()=>G?stgOf(G.sta[pt()]):0;
const mvOf=k=>effMv(k,curStg());
const shownOf=p=>{const e=p.e||mvOf(p.pk);return{r:p.r-e.up,c:p.c-e.arm}};
// ── 투수 카드(js/team.js PCARDS): G.pk[팀]. pcX = 그 팀 투수의 특성·필살기 식별자, ptX = 지금 던지는 투수
const pcX=t=>G&&G.pk&&PCARDS[G.pk[t]]?PCARDS[G.pk[t]].x:null, ptX=()=>pcX(pt());
// 투수 필살기 선택지: 공용 2종 + 투수 고유 1개. 이번 타석에 이미 켠 것(타석 지속형)·미션을 이미 달성했을 때의 완벽한 배합은 빠짐
const spOpts=t=>{const x=pcX(t);return['rise','win',x].filter(k=>k&&!(G.psa&&G.psa[k])&&!(k==='trio'&&G.mis&&G.mis.done))};
const PSA_ON=['tempo','bolt','anchor']; // 이번 공부터 타석 끝까지 켜지는 투수 필살기
// 주무기: 덱에 가장 많이 넣은 구종(같으면 먼저 고른 것)
const mainPk=t=>G.pit[t].reduce((a,k)=>G.pdeck[t][k]>G.pdeck[t][a]?k:a,G.pit[t][0]);
// 투구 체력: 1, 직전 공과 구속 2단계 차이면 +1(템포 [완급]은 없음). 전력투구 중이면 2배
const pitchCost=(pk,sp)=>(1+(G.prev&&Math.abs(PITCHES[pk].t-PITCHES[G.prev.pk].t)===2&&ptX()!=='tempo'?1:0))*((G.psa&&G.psa.bolt)||sp==='bolt'?2:1);
// ── 기세와 필살기: 팀마다 기세 5칸. 가득 차면 수비 때는 투수 필살기, 공격 때는 타자 필살기를 한 번 쓸 수 있음
const MO_NEED=10,MO_MAX=25; // 기세: 수비 때 아웃 1개 = +1, 공격 때 출루 1번 = +1. 필살기 한 번에 10 소모, 최대 25까지 모아 둠
const SP={rise:{n:'라이징 패스트볼',d:'실제 공이 후보 칸보다 한 칸 위로 솟아오름'},win:{n:'위닝샷',d:'정타도 약한 타구로 만드는 공 (타자 [약화 2]). 빗맞으면 파울 대신 헛스윙'}};
// ── 타자 필살기: 선수마다 하나(PLAYERS의 sp·sd). 지금 쓸 수 있는 것 = 타석 타자의 필살기(조건 충족 시) + 주자 필살기(플래시·블레이즈·코멧·고스트)
// G.bsa: 이번 타석에 켜진 필살기. NEXT_SW는 다음 스윙 한 번(resolve의 nx), 나머지는 타석 끝까지
// 이번 공만: luca(pend.eye)·zero(pend.zero)·ghost(pend.dstl). 즉시: counter·fortress·rock(쓰는 순간 효과, bsa로 타석당 한 번)
// 잔상(트윈)은 버튼으로 미리 쓰지 않고, 스윙한 뒤 실제 공을 보는 단계(phase 'zan')에서 고름 — zanOk·useZan
const NEXT_SW=['hawk','val','maxim','hermes','cheetah','bounce','scope','needle','core','link','volcano','gravity','storm'];
const flashOn=()=>G.bases.some(k=>pX(k)==='flash');
const fullB=()=>G.bases.every(Boolean), losing=()=>G.score[bt()]<G.score[pt()];
// 주자가 쓰는 필살기: 베이스에 있을 때 조건
const RUN_SP={flash:()=>1,blaze:()=>1,ghost:()=>!G.pend.dstl,comet:()=>G.outs===2};
function bspOpts(){
  if(!G||G.phase!=='bat'||!G.pend||G.mo[bt()]<MO_NEED)return[];
  const A=G.bsa,k=batKey(),x=pX(k),run=G.bases.some(Boolean),o=[],pd=G.pend;
  const ok={hawk:run,clark:!A.clarkUsed,julio:1,leon:G.balls===3&&G.strikes===2,val:1,maxim:1,dom:!G.log.length,noah:run,hermes:1,luca:!pd.eye,hein:1,
    cheetah:1,bounce:1,pulse:1,relay:G.bases.filter(Boolean).length>=2,
    scope:1,metro:1,needle:1,jackal:1,core:1,link:!!G.bases[0],zero:!G.log.length&&!pd.zero,silk:1,spectre:pd.stg>=2,
    titan:1,volcano:1,deadeye:fullB(),typhoon:1,gravity:1,revolver:1,crusher:1,storm:losing(),
    counter:1,chain:G.strikes===2,fortress:1,rock:!G.bs.draw.length&&G.bs.disc.some(c=>c!=='DOT'),atlas:1}[x];
  if(ok&&!A[x])o.push(k);
  for(const b of G.bases){const y=pX(b);if(b&&RUN_SP[y]&&!A[y]&&RUN_SP[y]()&&!o.includes(b))o.push(b)}
  return o;
}
function useBsp(k){const x=pX(k),pd=G.pend;
  if(x==='luca')pd.eye=true;else if(x==='zero')pd.zero=true;else if(x==='ghost')pd.dstl=k;else G.bsa[x]=1;
  // 즉시 효과
  if(x==='silk')kanpa(pd,1); // 변화 대응: 이번 공부터 [간파]
  if(x==='counter')G.rev=G.pc[pt()].hand.map(c=>({k:c,pre:0})); // 패 엿보기: 이번 공 다음부터 던질 수 있는 손패 전부
  if(x==='fortress'){const b=G.bs,n=b.hand.length;b.disc.push(...b.hand);b.hand=[];for(let i=0;i<n;i++)drawCard();b.newN=n;G.pseq=(G.pseq||0)+1;G.sel={ci:null,r:null,c:null}} // 카드 순환
  if(x==='rock'){const b=G.bs;b.draw=shuffle(b.disc.filter(c=>c!=='DOT'));b.disc=b.disc.filter(c=>c==='DOT')} // 바닥 긁기
  pd.bsp=k;G.mo[bt()]-=MO_NEED}
// ── 도루 지시(공격 팀마다 G.stl[t] = {on, keep}): 켜면 매 공(볼·스트라이크)마다 1·2루 주자가 모두 [도루](3루 주자는 안 뜀)
// 타석이 바뀌면 꺼짐. keep(설정 '도루 유지하기'를 켠 채 누른 경우)이면 계속 켜진 채로. keep은 행동(act)에 실어 온라인 상대와 맞춤
const stlOf=t=>(G.stl=G.stl||[{on:0,keep:0},{on:0,keep:0}])[t];
const canSteal=()=>!!G&&G.phase==='bat'&&!!G.pend&&!G.over&&!!((G.bases[1]&&!G.bases[2])||(G.bases[0]&&!G.bases[1])); // 앞 베이스가 비어 뛸 수 있는 주자가 있을 때(1·2루면 2루 주자부터)
// ── 특성 켜기·끄기: TR_TOG에 등록된 특성(pX 키 → {def: 기본값, bat: 타석에 있을 때만})만 버튼이 생김
// G.trSw[선수 키] = 켜짐 여부(없으면 기본값). 공격 팀의 타자·주자 중 해당 선수가 있을 때 타격 단계에서 바꿀 수 있음
// 트윈 [스위치 히터]: 켜면 좌타석. 타격 차례에 바꾸면 이번 공에 바로 적용(G.pend.side). 몸에 맞는 공 줄은 투구 때 서 있던 타석 기준(G.pend.hbC)
const TR_TOG={twin:{def:false,bat:1,lab:'좌타'}}; // lab: 버튼 글자(없으면 특성 이름)
const trOn=k=>{const s=G.trSw&&G.trSw[k];return s==null?!!(TR_TOG[pX(k)]&&TR_TOG[pX(k)].def):s};
const trTogOpts=()=>!G||G.phase!=='bat'||!G.pend||G.over?[]:[batKey(),...G.bases].filter((k,i,a)=>k&&a.indexOf(k)===i&&pX(k) in TR_TOG&&(!TR_TOG[pX(k)].bat||k===batKey()));
// 스위치 히터 전환: 타격 차례면 이번 공의 타석도 바꿈(고른 스윙 위치는 그대로, 카드가 놓일 수 없으면 가운데로)
const flipS=s=>s==='좌'?'우':'좌';
function flipSide(k){(G.trSw=G.trSw||{})[k]=!trOn(k);
  if(G.pend&&G.phase==='bat'){G.pend.side=flipS(G.pend.side);const s=G.sel;if(s&&s.c!=null){const ck=G.bs.hand[s.ci];if(ck&&!swOk(ck,s.r,s.c)){s.r=3;s.c=3}}}}
// 잔상(트윈 필살기): 스윙한 뒤 실제 공을 보고, 반대 타석에서 좌우가 뒤집힌 스윙(카드 모양·위치)으로 칠지 고름
const zanOk=()=>!!G&&G.phase==='bat'&&pX(batKey())==='twin'&&G.mo[bt()]>=MO_NEED;
function useZan(){const k=batKey();G.mo[bt()]-=MO_NEED;(G.trSw=G.trSw||{})[k]=!trOn(k);G.pend.side=flipS(G.pend.side);G.pend.bsp=k;G.pend.bspShown=false}
// AI: 실제 공에 대해 뒤집은 스윙이 더 잘 맞으면(정타 > 빗맞음 > 헛스윙) 잔상
function aiZan(a){if(a.type!=='swing'||!zanOk())return a;const ck=G.bs.hand[a.ci],pd=G.pend,v=x=>x==='D'?2:x==='L'?1:0;
  const v0=v(cover(ck,a.r,a.c,pd.r,pd.c));pd.side=flipS(pd.side);const v1=v(cover(ck,a.r,N-1-a.c,pd.r,pd.c));pd.side=flipS(pd.side);
  if(v1>v0){useZan();return{...a,c:N-1-a.c,zan:1}}return a}
const DOM_WIN=10; // 커트, 커트! 승리 조건(빗맞음 수)
const BSP_ON=['hawk','clark','julio','leon','val','maxim','dom','noah','hermes','hein','flash','cheetah','bounce','blaze','pulse','relay','comet','scope','metro','needle','jackal','core','link','silk','spectre','titan','volcano','deadeye','typhoon','gravity','revolver','crusher','storm','chain','atlas'];
// 안타(타석 결과 문구): 단타·2루타·3루타·홈런·내야 안타·기습 번트 안타 등. 병살타는 아님
const isHit=e=>!!e&&/안타|루타|홈런/.test(e)&&!/병살/.test(e);
function gain(t,n,why,R){if(n<=0||G.mo[t]>=MO_MAX)return;G.mo[t]=Math.min(MO_MAX,G.mo[t]+n);const s=`${TEAM[t]} 기세 +${n} (${why})`;if(R)(R.mo=R.mo||[]).push(s);else G.msg=(G.msg?G.msg+' · ':'')+s}
// 투수 덱 상태: 반 이닝마다 섞어서 2장 들고 시작, 매 투구 직전에 1장 뽑아 3장 중에서 고름. 3구종 덱은 1장 더(3장 들고 시작 → 4장 중에서)
const pHand=t=>3+(G.pit[t].length<=3?1:0);
// 견제: 손패 한 장을 버리고(타자에게 공개) 이번 공 주자 리드를 없앤다. 버린 만큼 손패는 그 타석 동안만 줄어든 채(pkl), 다음 타석 첫 공 때 메움(ref)
function doPick(t,i){
  const p=G.pc[t],k=p.hand.splice(i,1)[0];if(!k)return;p.disc.push(k);p.pkl=(p.pkl||0)+1;G.nolead=1;revDrop(k,1);
  const b=pickB(),out=rnd()<PICK_OUT;
  // 견제 연출(화면 전용): 판정 전 주자 상태와 수비 팀을 기억해 두면 다음 그리기 때 재생
  G.pickFx={b,out,b0:[...G.bases],ft:t,o0:G.outs,s0:[...G.score]};
  recAB({pick:1,b,out,pk:k});
  if(out){G.bases[b-1]=0;G.outs++;G.o0++;G.msg=`견제사! ${b}루 주자 아웃 · 버린 공 ${PITCHES[k].n}`;if(G.outs>=3){
    // 견제사로 3아웃: 바로 이닝을 넘기지 않고 결과 화면(견제 연출 → '공수 교대' 버튼). 넘기는 건 next()
    G.res={pick:1,pk:k,b,end:'견제사',steps:[`견제 · ${b}루 주자 아웃 (버린 공 ${PITCHES[k].n})`,'3아웃 · 공수 교대'],fx:{...G.pickFx}};G.pend=null;G.phase='result';return}}
  else G.msg=`견제 · 주자 리드 없음 · 버린 공 ${PITCHES[k].n}`;
}
// 견제할 베이스: 플래시가 있으면 플래시 쪽(여러 번 견제 가능), 아니면 1루·2루·3루 순. 고스트 [그림자 리드]는 견제를 당하지 않음(0이면 견제 불가)
function pickB(){const ok=i=>G.bases[i]&&pX(G.bases[i])!=='ghost',fi=G.bases.findIndex(x=>pX(x)==='flash');if(fi>=0)return fi+1;for(const i of [0,1,2])if(ok(i))return i+1;return 0}
// 수 읽기·패 엿보기(카운터): 타자에게 공개된 투수 손패 G.rev=[{k, pre}]. pre: 이번 공을 던지기 전부터 공개돼 있던 카드(던진 공은 판정 때 지움)
function revDrop(k,any){const R=G.rev;if(!R)return;const i=R.findIndex(e=>e.k===k&&(any||e.pre));if(i>=0)R.splice(i,1)}
function initP(t){const d=[];for(const[k,n] of Object.entries(G.pdeck[t]))for(let i=0;i<n;i++)d.push(k);G.pc[t]={draw:shuffle(d),hand:[],disc:[],fresh:1};for(let i=0;i<pHand(t)-1;i++)pDraw(t)}
function pDraw(t){const p=G.pc[t];if(!p.draw.length){p.draw=shuffle(p.disc);p.disc=[]}if(p.draw.length)p.hand.push(p.draw.pop())}
// 타자가 볼 때 아직 던질 수 있는 구종 = 최초 장수 − 버린 장수 > 0
const possible=t=>G.pit[t].filter(k=>G.pdeck[t][k]-G.pc[t].disc.filter(x=>x===k).length>0);
// 필살기로 바뀌는 실제 움직임: 라이징 한 칸 위 · 폭포 한 칸 아래 · 마구 옆으로 한 칸 더 · 스크루 옆으로 한 칸 덜
const effFor=(k,stg,sp)=>{const e=effMv(k,stg),g=Math.sign(e.arm);return sp==='rise'?{up:e.up-1,arm:e.arm}:sp==='fall'?{up:e.up+1,arm:e.arm}:sp==='spin'?{up:e.up,arm:e.arm+g}:sp==='rev'?{up:e.up,arm:e.arm-g}:e};
// 예상 도착 후보: 동체 시력(루카)은 실제 도착과 구종, 퍼스트 스트라이크(제로)는 존 안이면 도착 칸만(볼이면 아무것도 없음)
function ghostsAll(p){if(p.eye)return[{k:p.pk,r:p.r,c:p.c,eye:1}];if(p.zero)return inZ(p.r,p.c)?[{k:p.pk,r:p.r,c:p.c,z0:1}]:[];const s=shownOf(p),hd_=p.hide||[];return(p.poss||possible(pt())).filter(k=>!hd_.includes(k)).map(k=>{const e=effMv(k,p.stg);return{k,r:s.r+e.up,c:s.c+e.arm}})}
// 미션 판정(투구 시점): 직전 공과 이번 공으로 판단
function misHit(key,pk,r,c,e){
  const pv=G.prev;if(!pv)return false;
  if(key==='slow')return PITCHES[pv.pk].t===1&&PITCHES[pk].t===3;
  if(key==='hilo')return pv.r<=2&&r>=4;
  if(key==='tunnel'){const s={r:r-e.up,c:c-e.arm};return G.tun>=1&&pv.pk!==pk&&pv.s.r===s.r&&pv.s.c===s.c}
  return false;
}
function commitPitch(pk,r,c,sp){
  // 필살기는 선택지에 있고 기세가 찼을 때만(아니면 없던 것으로)
  if(sp&&(!spOpts(pt()).includes(sp)||G.mo[pt()]<MO_NEED))sp=null;
  if(PSA_ON.includes(sp))G.psa[sp]=1;
  const t=pt(),stg=curStg(),poss=possible(t),un=poss.filter(k=>k!==pk),e=effFor(pk,stg,sp);
  // 타자가 스윙하기 전까지 보여줄 '던지기 전' 투수 상태
  G.pv={sta:G.sta[t],disc:G.pc[t].disc.slice(),hand:G.pc[t].hand.length,done:!!(G.mis&&G.mis.done)};
  // 정확한 눈(루카): 타석에서 처음 볼을 골라낸 바로 다음 공은 스트라이크인지 볼인지 보임
  const zk=pX(batKey())==='luca'&&G.balls===1&&G.log.length&&G.log[G.log.length-1].txt==='볼'?(inZ(r,c)?'S':'B'):null;
  const side=sideOf(),hbC=hbpC();
  G.pend={pk,r,c,e,stg,poss,zk,hide:[],cost:pitchCost(pk,sp),sp:sp||null,pow:sp==='win'?2:0,side,hbC};
  // [간파]: 투수가 지침 이상이면 1번 · 실크 필살기 [변화 대응]이 켜져 있으면 1번 · 체인 [파울 커트]로 쌓인 만큼
  if(stg>=1)kanpa(G.pend,1);
  if(G.bsa.silk)kanpa(G.pend,1);
  if(G.kanpaNext){kanpa(G.pend,G.kanpaNext);G.pend.chainK=G.kanpaNext;G.kanpaNext=0}
  const hd_=G.pc[t].hand,i=hd_.indexOf(pk);if(i>=0)G.pc[t].disc.push(hd_.splice(i,1)[0]);
  G.sta[t]=Math.max(0,G.sta[t]-G.pend.cost);
  const M=G.mis;
  if(M&&M.pick&&!M.done&&misHit(M.pick,pk,r,c,e)){M.done=true;G.pend.mis=M.pick;
    if(M.pick==='slow')G.pend.pow+=1;else if(M.pick==='hilo')G.sta[t]=Math.min(STA_MAX,G.sta[t]+2)}
  // 완벽한 배합(트리오): 고른 미션을 바로 달성. 기세 보상(같은 터널·빠른 승부)은 결과 때(resolve)
  if(sp==='trio'&&M&&M.pick&&!M.done){M.done=true;G.pend.mis=M.pick;if(M.pick==='slow')G.pend.pow+=1;else if(M.pick!=='tunnel')G.sta[t]=Math.min(STA_MAX,G.sta[t]+2)}
  // 결정구(원픽): 다음 공에 주무기 한 장을 더 가져옴(beginPitch)
  if(sp==='onepick')G.pc[t].tut=1;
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
// 지금 타석의 타자가 서는 타석('좌'/'우', 이름 없는 타자는 null). 이번 공은 투구 때 정해진 G.pend.side, 아니면 선수 + 스위치 히터
const sideOf=()=>{if(!G||!G.lu)return null;if(G.pend&&G.pend.side)return G.pend.side;const k=batKey(),P=PLAYERS[k];if(!P)return null;return pX(k)==='twin'&&trOn(k)?(P.bat==='좌'?'우':'좌'):P.bat};
// 좌타면 카드 모양을 좌우 반전
const lhb=()=>sideOf()==='좌', rhb=()=>sideOf()==='우';
// 몸쪽 끝 줄(가장 몸쪽 세로줄): 우타는 왼쪽(0), 좌타는 오른쪽(N−1). 기다리면 몸에 맞는 공
const hbpC=()=>rhb()?0:N-1; // 이름 없는 타자는 그림(좌타석)에 맞춤
// pin: 핀포인트(니들 필살기) — 진한 칸의 상하좌우 칸도 진한 칸
const pinPat=p=>p.map((row,y)=>[...row].map((ch,x)=>ch==='D'||[[0,1],[0,-1],[1,0],[-1,0]].some(([a,b])=>(p[y+a]||'')[x+b]==='D')?'D':ch).join(''));
const pat=(k,pin)=>{const p=lhb()?CARDS[k].p.map(s=>[...s].reverse().join('')):CARDS[k].p;return pin?pinPat(p):p};
function cover(k,sr,sc,ar,ac,pin){const p=pat(k,pin),y=ar-sr+1,x=ac-sc+1;if(y<0||y>2||x<0||x>2)return null;const ch=p[y][x];return ch==='.'?null:ch}
function mini(k,s=12,canon){const p=canon?CARDS[k].p:pat(k),u=typeof s==='number'?s+'px':s;return`<span class="mini" style="grid-template-columns:repeat(3,${u})">${p.join('').split('').map((ch,i)=>`<i class="${ch==='.'?'e':ch}${i===4?' ctr':''}" style="width:${u};height:${u}"></i>`).join('')}</span>`}
// 구속 변화(터널링): 이전 공 대비 이번 공의 타격 보정 m(+1 [강화] / −1 [약화]). pk: 다른 구종이었다면(예상 후보 색칠용)
// pub: 타자 화면용(이번 공에 막 쓴 필살기는 결과 전까지 숨김)
function tunnel(pend,pk=pend.pk,pub){
  const x=pX(batKey()),A=G.bsa||{};
  if(A.metro)return{m:1,t:'필살기 [완벽한 박자] · 구속 변화와 관계없이 [강화]'};
  if(!G.prev)return{m:0,t:'타석 첫 공 · 보정 없음'};
  const Q=PITCHES[G.prev.pk],s=shownOf(pend),d=Math.abs(PITCHES[pk].t-Q.t);
  if(x==='metro'&&pk===G.prev.pk)return{m:1,t:`이전 공과 같은 구종(${Q.n}) · [템포] 위치와 관계없이 [강화]`};
  // 원픽 [주무기]: 4장 넣은 구종을 연속으로 던지면 위치와 관계없이 [약화](알고도 못 침)
  if(ptX()==='onepick'&&G.pdeck[pt()][pk]===4&&pk===G.prev.pk)return{m:-1,t:`이전 공과 같은 주무기(${Q.n}) 연속 · 투수 특성 [주무기] 알고도 못 침 [약화]`};
  // 리버스 [역회전]: 보이는 칸이 직전 공과 같거나 바로 왼쪽·오른쪽이고 옆으로 휘는 방향이 반대면 [약화] 하나 더
  const rv=ptX()==='rev'&&s.r===G.prev.s.r&&Math.abs(s.c-G.prev.s.c)<=1&&baseMv(pk).arm*baseMv(G.prev.pk).arm<0,RV=' · 투수 특성 [역회전] 휘는 방향이 반대 [약화]';
  // 타이밍 뺏기(템포 필살기): 구속 1단계 차이도 2단계처럼
  const tp=G.psa&&G.psa.tempo&&!(pub&&pend.sp==='tempo')&&d===1,dd=tp?2:d,TP=tp?'투수 필살기 [타이밍 뺏기] ':'';
  if(s.r!==G.prev.s.r||s.c!==G.prev.s.c){
    // 템포 [완급]: 구속 2단계 차이는 보이는 칸이 달라도 타이밍이 흔들림
    if(ptX()==='tempo'&&dd===2)return cX(batKey())==='laser'?{m:0,t:`이전 공(${Q.n})과 구속 ${d}단계 차이 · [레이저] 흔들리지 않음`}:{m:-1,t:`이전 공(${Q.n})과 구속 ${d}단계 차이 · ${TP}투수 특성 [완급] 위치와 관계없이 타이밍 흔들림 [약화]`};
    if(x==='val'&&!d)return{m:rv?0:1,t:`이전 공(${Q.n})과 같은 구속 · [육감] 위치와 관계없이 [강화]${rv?RV:''}`};
    return rv?{m:-1,t:`이전 공과 보이는 위치가 바로 옆${RV}`}:{m:0,t:'이전 공과 보이는 위치가 다름 · 보정 없음'}}
  let o;
  if(!d)o={m:1,t:`이전 공(${Q.n})과 같은 위치·같은 구속 · 눈에 익음 [강화]`};
  else if(dd===1)o={m:0,t:`이전 공(${Q.n})과 같은 위치, 구속 1단계 차이 · 보정 없음`};
  else if(cX(batKey())==='laser')o={m:0,t:`이전 공(${Q.n})과 같은 위치, 구속 ${d}단계 차이 · [레이저] 흔들리지 않음`};
  else o={m:-1,t:`이전 공(${Q.n})과 같은 위치, 구속 ${d}단계 차이 · ${TP}타이밍 흔들림 [약화]`};
  // 리버스 [역회전]: 옆으로 휘는 방향이 직전 공과 반대면 [약화] 하나 더
  if(rv)o={m:o.m-1,t:o.t+RV};
  return o;
}

let G=null;
// 난수: AI 대전은 Math.random, 실시간 대전은 두 기기가 같은 씨앗으로 같은 난수를 쓰게 해서 경기가 똑같이 흘러가게 함
let rnd=Math.random;
const seeded=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const bt=()=>G.half, pt=()=>1-G.half;
const human=t=>G.mode==='online'?t===NET.me:t===(G.me||0);
// 타격 단계에서 화면을 보는 쪽이 투수가 아니면, 이번 투구로 바뀐 투수 정보(체력·덱·미션)는 숨긴다
const hideP=()=>G&&(G.phase==='bat'||G.phase==='zan')&&G.pv&&!human(pt());
const seenSta=()=>hideP()?G.pv.sta:G.sta[pt()];
// 테마: 라이트(기본) / 다크(이전 색감)
const THEME=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
try{if(localStorage.getItem('sbb-theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}
const VER='2026.12.25-10';
const NET={room:null,code:null,me:0,peer:null,mine:[],ready:false,seed:0,status:''};

// AI 대전: B=[내 팀, AI 팀]. 내가 홈(말 공격)이면 순서를 바꿔 넣는다
function newGame(mode,inn,B,seed){
  let me=0;if(mode==='ai'){me=SET.side==='home'?1:SET.side==='rand'?(Math.random()<.5?0:1):0;if(me)B=[B[1],B[0]]}
  rnd=mode==='online'?seeded(seed):Math.random;
  G={mode,inn,nAct:0,pit:[B[0].pit,B[1].pit],pdeck:[B[0].pdeck,B[1].pdeck],pc:[null,null],deck:[B[0].deck,B[1].deck],pk:[pcKey(B[0]),pcKey(B[1])],phand:[PCARDS[pcKey(B[0])].hand,PCARDS[pcKey(B[1])].hand],psa:{},lu:[lineupOf(B[0]),lineupOf(B[1])],lpos:[posOf(B[0]),posOf(B[1])],inning:1,half:0,score:[0,0],outs:0,balls:0,strikes:0,bases:[0,0,0],bsa:{},win:null,li:[0,0],sta:[STA_MAX,STA_MAX],visit:[1,1],mo:[0,0],paHalf:0,hist:[],cur:null,phase:'pitch',pend:null,prev:null,draft:{},sel:{},bs:null,log:[],res:null,over:false,msg:'',me};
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
  const x=pX(batKey());
  // 큰 손(포트리스): 타석을 시작할 때 1장 더
  for(let i=0;i<2+(x==='fortress'?1:0);i++)drawCard();
  // 지난 타석에 견제로 줄어든 투수 손패는 이번 타석 첫 공 때 메움
  {const ph=G.pc[pt()];if(ph.pkl){ph.ref=ph.pkl;ph.pkl=0}}
  G.o0=G.outs;G.balls=G.strikes=0;G.log=[];G.bsa={};G.psa={};G.risp0=!!(G.bases[1]||G.bases[2]);G.prev=null;G.skip=0;G.extra=0;G.foul2=0;G.tun=0;G.swung=0;G.kanpaNext=0;G.nx={};G.trc=G.trc||{};
  // 연결(링크): 같은 이닝의 직전 타자가 안타 · 불붙은 방망이(리볼버): 이 선수의 직전 타석이 안타
  G.linkOn=x==='link'&&!!G.lastHit;G.revHot=x==='revolver'&&!!(G.phit&&G.phit[batKey()]);
  // 수 읽기(카운터): 타석을 시작할 때 투수 손패 한 장 공개
  G.rev=[];if(x==='counter'){const h=G.pc[pt()].hand;if(h.length)G.rev=[{k:h[rnd()*h.length|0],pre:1}]}
  // 미션 2장(트리오 [3구종 장인] + 3구종 덱이면 3장) 중에서
  const mk=shuffle(Object.keys(MISSIONS)).slice(0,ptX()==='trio'&&G.pit[pt()].length===3?3:2);G.mis={offer:mk,pick:G.mode==='ai'&&!human(pt())?mk[rnd()*mk.length|0]:null,done:false};
  beginPitch();
}
// 타석 중 덱이 바닥나면 다시 섞지 않고 '안간힘'(진한 칸 1개) 카드만 계속 받는다. 도미니크(끈질김)는 '커트', 록(최후의 수단)은 '정조준'
function drawCard(){const b=G.bs,x=pX(batKey());b.hand.push(b.draw.length?b.draw.pop():x==='dom'?'CUT':x==='rock'?'CT':'DOT')} // 최후의 수단(록): 안간힘 대신 정조준
function beginPitch(){
  G.res=null;G.pend=null;G.nolead=0;G.draft={pk:null,r:null,c:null,sr:null,sc:null};G.phase='pitch';
  // 화면 연출용: 투구마다 진입 번호를 올리고, 이번에 새로 받은 구종 수를 기록(덱을 새로 꾸린 직후면 손패 전부)
  {const ph=G.pc[pt()],h0=ph.fresh?0:ph.hand.length;for(let i=1+(ph.ref||0);i>0;i--)pDraw(pt());ph.ref=0;
  // 결정구(원픽): 주무기 한 장을 덱(없으면 버린 카드)에서 손패로
  if(ph.tut){ph.tut=0;const m=mainPk(pt());for(const L of[ph.draw,ph.disc]){const i=L.lastIndexOf(m);if(i>=0){ph.hand.push(L.splice(i,1)[0]);break}}}
  ph.newN=ph.hand.length-h0;ph.fresh=0;G.pseq=(G.pseq||0)+1}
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
  if(!human(bt())){if(G.mode==='online'){render();return netPump()}return resolve(aiZan(aiBat()))}
  render();
}

