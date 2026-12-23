// 수비 보드와 수비·주루 판정(defend, runPlay)
// ── 수비 보드: 한 변 6칸 육각 마름모, 축 좌표 (q,r). 홈 (5,0), 좌측선 (-1,0), 중앙 (-1,1), 우측선 (0,1)
// 한 변 11칸(0~10). 예전 6칸 보드를 2배로 잘게 쪼갬. 베이스 사이 4칸
// 한 변 12칸(0~11): 외야를 한 칸 넓힘. 홈은 (11,0)
const FS=11,BG=4,REACT=2,BAT_DELAY=1.75;
const FIELD={P:['투수','투',[9,2]],'1B':['1루수','1',[11,4]],'2B':['2루수','2',[9,4]],'3B':['3루수','3',[7,0]],SS:['유격수','유',[7,2]],LF:['좌익수','좌',[3,2]],CF:['중견수','중',[3,8]],RF:['우익수','우',[9,8]],C:['포수','포',[11,0]]};
const BASES=[[11,0],[11,4],[7,4],[7,0]], BN=['홈','1루','2루','3루'];
const DIR={L:{v:[-1,0],n:'좌측'},C:{v:[-1,1],n:'중앙'},R:{v:[0,1],n:'우측'}};
const hd=(a,b)=>{const q=b[0]-a[0],s=b[1]-a[1];return(Math.abs(q)+Math.abs(s)+Math.abs(q+s))/2};
const onB=p=>p[0]>=0&&p[0]<=FS&&p[1]>=0&&p[1]<=FS;
const stepP=(p,v)=>{const n=[p[0]+v[0],p[1]+v[1]];return onB(n)?n:p};
// 매 칸마다 홈에서 1거리 멀어지는 방향(좌측·중앙·우측 중 가능한 것) 중 하나를 무작위로 고름
function outward(p){const x=FS-p[0],y=p[1],o=[];if(x>=y)o.push([-1,0]);o.push([-1,1]);if(y>=x)o.push([0,1]);return o.filter(v=>onB([p[0]+v[0],p[1]+v[1]]))}
const zoneOf=p=>{const x=FS-p[0],y=p[1];return x>y?'좌측':y>x?'우측':'중앙'};
// hard: 하드 히트(하인리히 필살기) — 바로 잡힐 뜬공도 놓치고, 공을 줍는 시간(HARD_PICK)이 생김
function defend(d,tk,fly,hard){
  const path=[BASES[0]];
  // 칸마다 바깥쪽 방향 하나를 고르되, 절반 확률로 직전 방향을 이어감(타구가 덜 휘청이게)
  let pv=null;
  while(path.length<=FS){const p=path[path.length-1],o=outward(p),keep=pv&&o.some(v=>v[0]===pv[0]&&v[1]===pv[1])&&rnd()<MOMENTUM,v=keep?pv:o[rnd()*o.length|0];pv=v;path.push([p[0]+v[0],p[1]+v[1]])}
  // 땅볼은 내야를 틱당 GSPD칸으로 빠르게 지나가고(수비수 정면이 아니면 빠져나감), 외야에서는 틱당 1칸으로 느려짐
  const roll=t=>{const k=Math.max(0,t-tk);if(fly)return d+Math.min(k,FLY_ROLL);const inf=Math.max(0,Math.ceil((OF_START-d)/GSPD));return k<=inf?d+GSPD*k:d+GSPD*inf+(k-inf)};
  const at=t=>path[Math.min(FS,Math.max(0,Math.round(roll(t))))], land=path[d];
  // 제트 수비수: 타구마다 JET_P 확률로 한 칸 더 멀리까지 닿음(조금 일찍 출발하는 셈)
  const ext={};for(const k in FIELD)if(k!=='C'&&fcX(k)==='jet'&&rnd()<JET_P)ext[k]=1;
  for(let t=tk;t<40;t++){
    const pos=at(t);let who=null,bd=99;
    for(const k in FIELD){if(k==='C')continue;const dd=hd(FIELD[k][2],pos);if(dd<=t-REACT+(ext[k]||0)&&dd<bd){bd=dd;who=k}}
    if(who){const c0=fly&&t===tk,caught=c0&&!hard,pick=c0&&hard?HARD_PICK:fly&&!caught&&d>=OF_D&&hd(BASES[0],pos)>hd(BASES[0],FIELD[who][2])?OF_PICK:!caught&&OFS.includes(who)?OF_GPICK:!caught?IF_PICK+(!fly&&pX(batKey())==='bounce'?BOUNCE_PICK:0)-(!fly&&GG()&&G.psa&&G.psa.anchor&&!OFS.includes(who)?ANCHOR_PICK:0):0;const wall=fly&&!caught&&Math.round(roll(t))>=FS?WALL:0;const hold=holdOf(who,pick+wall);return{d,tk,path,land,t,pos,who,fly,caught,at,pick,wall,tt:t+hold,ext:ext[who]||0,tag:holdOf(who,TAG_HOLD)}}
  }
}
const LEAD=1, PICK_OUT=.05; // 기본 리드(칸), 견제 아웃 확률
const ANCHOR_PICK=.5; // 병살 유도(앵커 필살기): 내야수 땅볼 처리 시간 −.5
const HARD_PICK=1, ARM_UP=2, DASH_K=.3, JET_P=.3, DRILL_SAFE=.7, LASER_Q=.5, IF_PICK=1, SLIDE_OUT=.5, BOUNCE_PICK=.5;
// BOUNCE_PICK: 바운스 [높은 바운드] 땅볼을 내야수가 처리하는 시간 추가 / 하드 히트 줍는 시간, 캐논 송구 +2, 번개처럼 질주 시간 배율, 제트 수비 한 칸 더 갈 확률, 드릴이 받는 클로스 플레이 세이프 확률 배율, 레이저 잡고 던지는 시간 단축(틱), 내야수가 땅볼 등을 잡아 던지기까지 걸리는 틱, [슬라이딩] 클로스 플레이 아웃 확률 배율
// 선수 특성: 경기(G)와 선수 표(PLAYERS)가 없으면(시뮬레이터) 기본값
const pX=k=>typeof PLAYERS!=='undefined'&&PLAYERS[k]?PLAYERS[k].x:null;
const batKey=()=>G&&G.lu?G.lu[G.half][G.li[G.half]%9]:null;
const cX=k=>typeof PLAYERS!=='undefined'&&PLAYERS[k]?PLAYERS[k].c:null; // 역할군
// 수비 위치(FIELD 키)를 맡은 수비 팀 선수의 역할군. 투수·시뮬레이터는 없음
// 관통(하인리히): 하인리히의 타구에는 수비 팀 역할군 수비 특성이 발동하지 않음
const fcX=who=>{if(!G||!G.lu||!G.lpos||pX(batKey())==='hein')return null;const t=1-G.half,i=G.lpos[t].indexOf(who);return i>=0?cX(G.lu[t][i]):null};
// [질주]: 달리는 속도 ×(2+n)/2 (질주 1 = 1.5배, 2 = 2배, 3 = 2.5배) → 1칸에 걸리는 틱 = RUN×2/(2+n)
// 출처(겹치면 더함): 제트 역할군(베이스에 있던 주자) 1 · 치타 [가속](타자 주자) 1 · 치타 필살기 [한 베이스 더](타자 주자, 인플레이) 2
//  블레이즈 필살기 [연쇄 질주](베이스 주자, 인플레이) 2 · 릴레이 [페이스메이커](릴레이보다 뒤 베이스 주자·타자 주자) 1 · 릴레이 필살기 [일제 출발](베이스 주자) 1
// cur: 출발 베이스(타자 0), hit: 인플레이 타구(도루가 아님)
const GG=()=>typeof G!=='undefined'&&G&&G.lu?G:null;
const dashN=(k,bat,cur,hit)=>{let n=0;const x=pX(k),g=GG();
  if(!bat&&cX(k)==='jet')n++;
  if(bat&&x==='cheetah')n++;
  if(g){const A=g.bsa||{};
    if(bat&&hit&&g.nx&&g.nx.cheetah)n+=2;
    if(!bat&&hit&&A.blaze)n+=2;
    if(!bat&&A.relay)n++;
    const ri=g.bases.findIndex(b=>pX(b)==='relay');if(ri>=0&&(bat?1:cur!=null&&cur<ri+1))n++}
  return n};
const runAt=n=>RUN*2/(2+n);
const runOf=(k,bat,cur,hit)=>runAt(dashN(k,bat,cur,hit));
// [슬라이딩]: 클로스 플레이에서 아웃될 확률 ×SLIDE_OUT^n. 지금 출처: 헤르메스(민첩)
const slideN=k=>pX(k)==='hermes'?1:0;
// 헤드퍼스트(펄스 필살기): 이번 타석 동안 공격 팀 주자는 클로스 플레이에서 반드시 세이프
const headFirst=()=>{const g=GG();return!!(g&&g.bsa&&g.bsa.pulse)};
// 클로스 플레이 확률 판정: m = 공 도착 − 주자 도착(+면 주자가 먼저). 동시면 CLOSE_SAFE, 공이 앞설수록 0으로, 주자가 앞설수록 1로.
// rc: 공을 받아 태그·포스하는 수비수(드릴이면 세이프 확률 감소), k: 주자 선수 키([슬라이딩])
const closeSafe=(m,rc,k)=>{if(headFirst())return true;const ps=(m<=0?CLOSE_SAFE*(1+m/CLOSE_W):CLOSE_SAFE+(1-CLOSE_SAFE)*m/CLOSE_W)*(fcX(rc)==='drill'?DRILL_SAFE:1);return rnd()<1-(1-ps)*Math.pow(SLIDE_OUT,slideN(k))};
// 송구 속도: 그 수비 위치의 선수가 캐논이면 +2
const thrOf=who=>fcX(who)==='cannon'?THROW+ARM_UP:THROW;
// 잡고 던지기까지 더 걸리는 시간: 레이저는 짧게(0 아래로는 안 내려감)
const holdOf=(who,h)=>fcX(who)==='laser'?Math.max(0,h-LASER_Q*(OFS.includes(who)?.5:1)):h; // 레이저: 내야수는 LASER_Q, 외야수는 절반
// 리드: 기본 LEAD 1칸. 견제한 공에는 리드 없음(플래시 [리드오프]·고스트 [그림자 리드]는 유지)
// 2칸: 릴레이 필살기 [일제 출발](모든 주자) · 코멧 [2아웃 스타트](2아웃)
const leadOf=k=>{const x=pX(k);if(G.nolead&&x!=='flash'&&x!=='ghost')return 0;return G.bsa&&G.bsa.relay||x==='comet'&&G.outs===2?2:LEAD};
const CLOSE_SAFE=.3, CLOSE_W=.5, CLOSE_VIS=1, MOMENTUM=0, OF_D=8, OF_PICK=2, RUN=1, THROW=5, RELAY=.45, RELAY_VAR=1, WALL=1.25, FLY_ROLL=1, TAG_HOLD=1, RUN_LEAD=.5, GSPD=2, OF_START=7, OF_GPICK=1.75, OFS=['LF','CF','RF']; // OF_GPICK: 외야수가 땅볼·안타를 잡아 던지기까지 더 걸리는 틱 // RUN: 주자가 1칸 가는 틱, THROW: 송구가 1틱에 가는 칸 // 깊은 뜬공(8칸 이상)을 못 잡으면, 펜스 앞에서 튄 공을 주워 던지기까지 더 걸리는 틱 // 공과 주자가 동시에 도착하면 이 확률로 세이프
// 베이스 커버: 그 베이스 담당 수비수가 못 오면(공을 잡았거나 송구를 받은 사람) 가장 가까운 다른 내야수가 커버하러 뜀
const BASE_MAN=['C','1B','2B','3B'];
// 커버하러 가는 수비수는 타구를 쫓지 않고 정해진 베이스로 가므로 반응이 빠름(COVER_REACT). 거리가 같으면 유격수·2루수 우선, 투수는 마지막
const COVER_REACT=2;
function coverOf(b,excl){
  const B=BASES[b%4];let k=BASE_MAN[b%4];
  if(excl.includes(k)){let bd=99;for(const x of ['SS','2B','1B','3B','P']){if(excl.includes(x))continue;const d=hd(FIELD[x][2],B);if(d<bd){bd=d;k=x}}}
  const d=hd(FIELD[k][2],B);return{k,at:d?COVER_REACT+d:0};
}
// 공이 베이스에 닿는 시각: 공을 든 수비수가 직접 뛰기 vs 커버하러 온 수비수에게 송구 중 빠른 쪽
function ballTo(src,b,excl){
  const B=BASES[b%4],d=hd(src.pos,B),cv=coverOf(b,excl),run=src.t+d,thr=Math.max(src.t+d/thrOf(src.who),cv.at);
  return (d===0||run+1<thr)?{b,at:run,self:true,cov:null,from:src.pos,ft:src.t,who:src.who}:{b,at:thr,self:false,cov:cv,from:src.pos,ft:src.t,who:src.who};
}
// 주루와 송구. 땅볼·안타: 포스 주자를 잡고 가능하면 병살. 잡힌 뜬공: 주자들이 태그업을 시도하고, 수비는 가장 앞선 주자에게 송구
function runPlay(fd,caught){
  const occ=b=>G.bases[b-1],rs=[];
  // 주자는 기본 리드 1칸(견제구를 던진 공에는 리드 없음). 잡힌 뜬공은 태그업이라 리드 없음
  // 도루로 스타트를 끊은 주자(도루 버튼 ON): 투구와 함께 뛰었으므로 타구 순간에는 이미 출발해 있음 → 출발 시각 RUN_LEAD − 투구 딜레이(STEAL_D)
  const sg=!caught&&GG()&&typeof stealers==='function'&&G.pend?stealers():[],jump=sg.length?STEAL_D[PITCHES[G.pend.pk].t]:0;
  for(let i=3;i>=1;i--)if(occ(i)){const k=occ(i),go=sg.includes(k);rs.push({cur:i,k,run:runOf(k,0,i,!caught),st:caught?fd.t:RUN_LEAD-(go?jump:0),go,tag:caught?1:0,lead:caught?0:leadOf(k)})}
  if(!caught){const k=batKey();rs.push({cur:0,k,run:runOf(k,1,0,1),st:BAT_DELAY,bat:1})} // 타자 주자도 공보다 먼저 닿을 수 있으면 홈까지(그라운드 홈런)
  const src={pos:fd.pos,t:caught?fd.t+(fd.tag!=null?fd.tag:TAG_HOLD):fd.tt,who:fd.who},ARR=(x,b)=>x.st+BG*x.run*(b-x.cur)-(x.lead||0)*x.run;
  const first=b=>ballTo(src,b,[fd.who]);
  // 내야 안타(바운스 필살기): 땅볼이면 타자는 1루에서 반드시 세이프(병살 송구도 받지 않음)
  const nx=GG()&&G.nx||{},safeBat=!caught&&!fd.fly&&!!nx.bounce;
  for(const x of rs){
    x.min=!caught&&(x.bat||x.cur===1||(x.cur===2&&occ(1))||(x.cur===3&&occ(1)&&occ(2)))?x.cur+1:x.cur;
    x.s=x.cur;for(let b=x.cur+1;b<=4;b++){const a=ARR(x,b),bb=first(b).at;if(a<bb)x.s=b;else break}
    if(x.bat&&safeBat)x.s=Math.max(x.s,1);
  }
  const outs=[],closes=[],throws=[];
  // 클로스 플레이: 공과 주자 도착 차이가 CLOSE_W 이내면 확률 판정. 동시면 CLOSE_SAFE, 공이 앞설수록 세이프 확률이 0으로, 주자가 앞설수록 1로
  // 아슬아슬(CLOSE_W 밖 CLOSE_VIS 이내): 결과는 그대로, 연출만 클로스 플레이처럼(near). a = 주자 도착 시각
  const judge=(x,b,T,rc)=>{const a=ARR(x,b),m=T-a;if(Math.abs(m)>CLOSE_W){if(Math.abs(m)<=CLOSE_VIS)closes.push({x,safe:m>0,T,base:b,near:1,a});return m<0}
    const safe=closeSafe(m,rc,x.k);closes.push({x,safe,T,base:b});return!safe};
  let tgt=caught?null:rs.find(x=>x.s<x.min);
  const outsBefore=G.outs;
  if(tgt){
    const b1=caught?tgt.s:tgt.min,th=first(b1);throws.push(th);
    if(judge(tgt,b1,th.at,th.self?th.who:th.cov.k)){outs.push({x:tgt,base:b1,T:th.at});tgt.out=1;tgt.fin=b1;tgt.outT=th.at}
    // 병살: 첫 포스 아웃을 잡은 수비수가 이어서 다른 포스 주자에게 송구
    if(!caught&&tgt.out&&outsBefore+1<3){
      const recv=th.self?fd.who:th.cov.k,src2={pos:BASES[b1%4],t:th.at+holdOf(recv,RELAY+rnd()*RELAY_VAR),who:recv};let best=null;
      for(const y of rs){if(y===tgt||y.min<=y.cur||y.min===b1||(y.bat&&safeBat))continue;const h2=ballTo(src2,y.min,[fd.who,recv]),m=ARR(y,y.min)-h2.at;if(m>=0&&(!best||m>best.m))best={y,h2,m}}
      if(best){throws.push(best.h2);if(judge(best.y,best.y.min,best.h2.at,best.h2.self?best.h2.who:best.h2.cov.k)){outs.push({x:best.y,base:best.y.min,T:best.h2.at});best.y.out=1;best.y.fin=best.y.min;best.y.outT=best.h2.at}}
    }
  }
  let cap=4;
  for(const x of rs){if(x.out){cap=x.fin-1;continue}x.fin=Math.max(x.min,Math.min(x.s,cap));cap=x.fin===4?4:x.fin-1}
  const bat0=caught?null:rs[rs.length-1],ahead=y=>rs.filter(x=>!x.bat&&x.cur>y.cur&&!x.out&&x.fin<4);
  // 이어 치기(링크 필살기): 타자가 살면 1루 주자는 3루까지(막는 앞 주자는 홈까지 밀려 들어옴)
  let link=null;
  if(!caught&&nx.link&&!bat0.out){const r1=rs.find(x=>x.cur===1&&!x.bat);if(r1&&!r1.out&&r1.fin<3){link=r1;for(const y of ahead(r1))if(y.fin<=3)y.fin=4;r1.fin=3}}
  // 끝까지 달려(코멧 필살기): 타구가 바로 잡히지 않으면 코멧과 앞선 주자는 홈까지. 코멧은 공과 거의 동시(클로스 플레이)여도 세이프
  let comet=null;
  if(!caught&&G.bsa&&G.bsa.comet){const c=rs.find(x=>!x.bat&&!x.out&&pX(x.k)==='comet');if(c&&c.fin<4){comet=c;for(const y of ahead(c))y.fin=4;c.fin=4;
    if(!throws.length){const th=first(4);throws.push(th);const a=ARR(c,4),m=th.at-a;
      if(m<-CLOSE_W){outs.push({x:c,base:4,T:th.at,tag:1});c.out=1;c.outT=th.at}
      else if(m<=CLOSE_W)closes.push({x:c,safe:true,T:th.at,base:4})}}}
  if(!throws.length){const lead=caught?rs.find(x=>x.fin>x.cur):rs[rs.length-1];if(lead){const th=first(lead.fin);throws.push(th);
    // 내야수가 처리한 공에 주자가 CLOSE_VIS 이내로 먼저 닿으면(내야 안타 등) 세이프 그대로, 연출만 클로스 플레이(near)
    const a=ARR(lead,lead.fin),m=th.at-a;if(lead.fin<4&&!OFS.includes(fd.who)&&m>0&&m<=CLOSE_VIS)closes.push({x:lead,safe:true,T:th.at,base:lead.fin,near:1,a})}}
  // 번개처럼(플래시 필살기): 타구가 바로 잡히지 않으면(땅볼 아웃·야수 선택 포함) 플래시와 그 앞 주자는 홈까지
  // (포스 아웃으로 3아웃이면 득점은 applyCall에서 취소됨)
  let flash=null;
  if(!caught&&G.bsa&&G.bsa.flash){const f=rs.find(x=>!x.bat&&!x.out&&pX(x.k)==='flash');if(f){flash=f.k;const Tb=first(1).at;// 낙구한 공이 1루에 닿을 수 있는 가장 이른 시각보다 먼저 홈에 들어오는 속도
    for(const x of rs)if(!x.bat&&x.cur>=f.cur&&!x.out&&x.fin<4){x.fin=4;x.dash=1;x.run=Math.max(.02,Math.min(x.run*DASH_K,(Tb-.15-x.st)/(BG*(4-x.cur)-(x.lead||0))))}}}
  for(const x of rs)x.arr=ARR(x,x.fin);
  return{flash,rs,outs,closes,throws,caught,bat:caught?null:rs[rs.length-1],safeBat,link:link&&link.k,comet:comet&&comet.k,jump:rs.some(x=>x.go)};
}

// [도루]: 투구와 함께 다음 베이스로 뜀(3루 주자는 홈스틸 — 도루 버튼으로는 안 뜀, 특성·필살기용). 인플레이·파울·볼넷이 아닌 공에서만 판정
//  포수는 가장 앞선 주자에게만 던지고, 뒤따른 주자는 송구 없이 세이프(ai.js resolve)
//  주자 도착 = 출발 RUN_LEAD + (4칸 − 리드) × 1칸 시간([질주] 반영)
//  공 도착 = 구속별 딜레이 STEAL_D + 포수 처리 STEAL_HOLD(레이저 포수는 짧게) + 포수 → 베이스 송구(캐논 포수는 빠르게)
//  차이가 CLOSE_W 이내면 클로스 플레이(받는 수비수가 드릴이면 잘 잡음, 주자 [슬라이딩] 반영)
const STEAL_D=[0,.4,.7,1],STEAL_HOLD=1;
function stealCalc(i,pk){const k=G.bases[i],b=i+2,A=RUN_LEAD+(BG-leadOf(k))*runOf(k,0,i+1,0),B=STEAL_D[PITCHES[pk].t]+holdOf('C',STEAL_HOLD)+hd(BASES[0],BASES[b%4])/thrOf('C');return{k,b,A,B,m:B-A,rc:BASE_MAN[b%4]}}
function doSteal(i,pk){const c=stealCalc(i,pk),close=Math.abs(c.m)<=CLOSE_W,safe=close?closeSafe(c.m,c.rc,c.k):c.m>0;
  G.bases[i]=0;if(safe){if(c.b===4)G.score[bt()]++;else G.bases[c.b-1]=c.k}else{G.outs++;G.o0++}return{...c,close,safe}} // 도루 실패 아웃은 투수 체력 회복에 세지 않음(견제사와 같음)
const TRJ={F:'뜬공',N:'라인드라이브',G:'땅볼'}, TEAM=['원정','홈'];
const N=7;

const $=id=>document.getElementById(id);
const inZ=(r,c)=>r>=2&&r<=4&&c>=2&&c<=4, inG=(r,c)=>r>=0&&r<N&&c>=0&&c<N;
// 스윙 위치: 중심은 그리드 안 어디든, 카드의 칸(진한·연한) 하나라도 존에 걸치면 됨
const swOk=(k,r,c)=>inG(r,c)&&pat(k).some((row,y)=>[...row].some((ch,x)=>ch!=='.'&&inZ(r+y-1,c+x-1)));
