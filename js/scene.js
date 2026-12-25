// 장면 계산: 카메라와, 지금(또는 연출 시각 t)에 누가 어디 있는지. 그리기는 js/art.js·js/view-game.js
// 장면 = {cam, figs:[{t:'p'말|'u'심판, X, Z, …}], lines, ring, ball, trail, hit}. figs는 먼 것부터
const TCOL=[['#0b56b8','#062f6b'],['#ea0029','#8a0018']]; // 원정 파랑, 홈 빨강 (상의, 모자)
const CAMS={bat:{H0:61,f:136,h:1.33,d:.3},def:{H0:60,f:185,h:3.6,d:2}};
const wp=p=>{const q=(p[0]-(FS-10))/2,r=p[1]/2;return[0.866*(q+r)-4.33,2.5-0.5*(q-r)]};
const lerp=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
// 구장 좌표(X 오른쪽, Z 앞쪽, Y 위) → 화면(폭 400 기준) [x, y, 1칸 크기]
function P3(X,Z,Y,c){const z=Math.max(.15,Z+c.d);return[200+c.f*X/z,c.H0+c.f*(c.h-Y)/z,c.f/z]}
// 말 크기: 수비 장면(높은 시점)은 거리에 따른 크기 차이를 줄임
const figK=(s,c)=>c===CAMS.def?34*Math.pow(s/62,.55):s*.55;
const RCOL={jet:'#2f6fed',laser:'#16a35a',cannon:'#e5484d',drill:'#d49400'};
const SKINS={hat:{n:'머리 장식',d:'모자 장식: 제트 날개 · 레이저 고글 · 캐논 포신 · 드릴 뿔',price:0},ring:{n:'받침 색',d:'말 받침 윗면이 역할군 색',price:0},chest:{n:'가슴 엠블럼',d:'몸 가운데 역할군 색 아이콘',price:0}};
const SKIN={own:[],on:null};
try{const v=JSON.parse(localStorage.getItem('sbb-skin'));if(v&&Array.isArray(v.own)){SKIN.own=[...new Set(v.own.filter(k=>SKINS[k]))];if(SKINS[v.on]&&SKIN.own.includes(v.on))SKIN.on=v.on}}catch(e){}
const skinSave=()=>{try{localStorage.setItem('sbb-skin',JSON.stringify(SKIN))}catch(e){}};
// 그 팀에서 수비 위치 k를 맡은 선수의 역할군(그림용. 판정의 fcX와 달리 관통과 관계없이)
const roleAt=(k,t)=>{if(!G||!G.lpos)return null;const i=G.lpos[t].indexOf(k);return i>=0?cX(G.lu[t][i]):null};
// 수비수 이름표: 수비 팀 타순에서 그 위치를 맡은 선수 이름(투수는 투수 카드 이름)
const fName=(k,t)=>{if(k==='P'&&G&&G.pk)return PCARDS[G.pk[t]].n;const i=G&&G.lpos?G.lpos[t].indexOf(k):-1,P=i>=0&&PLAYERS[G.lu[t][i]];return P?P.n:FIELD[k][0]};
const fig=(X,Z,col,o)=>({t:'p',X,Z,col,op:1,run:null,wind:null,role:null,lab:'',...o}), ump=(X,Z,call)=>({t:'u',X,Z,call});
const far=L=>L.sort((a,b)=>b.Z-a.Z);
const NOLEAD_VIS=.09;
// 투구·타격 장면. V: 그릴 상태(없으면 지금 상태). 타격 직후 연출 중에는 판정 전 주자 위치
function sceneBat(V){
  const bases=V?V.bases:G.bases,nolead=V?V.nolead:G.nolead,figs=[];
  // 이름표(전략 정보): 투수 차례에는 내 수비수 이름, 타자 차례에는 우리 주자 이름. 상대 화면에는 보이지 않음
  const nmF=!V&&G.phase==='pitch'&&human(pt()),nmR=!V&&(G.phase==='bat'||G.phase==='zan')&&human(bt());
  for(const k in FIELD){if(k==='C')continue;const[X,Z]=wp(FIELD[k][2]);figs.push(fig(X,Z,TCOL[pt()],{k,glove:1,role:roleAt(k,pt()),lab:nmF&&k!=='P'?fName(k,pt()):''}))}
  // 주자는 다음 베이스 쪽으로 리드(견제한 공에는 베이스에 붙어 있음)
  bases.forEach((o,i)=>{if(o){const ld=nolead&&pX(o)!=='flash'&&pX(o)!=='ghost'?NOLEAD_VIS:LEAD/BG,[X,Z]=lerp(wp(BASES[i+1]),wp(BASES[(i+2)%4]),ld);figs.push(fig(X,Z,TCOL[bt()],{role:cX(o),aura:!V&&G.bsa&&G.bsa.flash&&pX(o)==='flash',lab:nmR?(PLAYERS[o]?PLAYERS[o].n:'주자'):''}))}});
  return{cam:CAMS.bat,figs:far(figs),lines:[]}}
// 견제 장면(높은 시점). fx={b,out,b0,ft}, t는 초. 공 도착 PICK_T, 주자 도착은 아웃이면 조금 늦게, 세이프면 조금 빨리
const PICK_T=1,PICK_COV={1:'1B',2:'SS',3:'3B'};
const flight=(a,b,g,h)=>({p:lerp(a,b,g),Y:.45+h*Math.sin(Math.PI*g)});
function scenePick(fx,t){
  const b=fx.b,B=BASES[b],cov=PICK_COV[b],fc=TCOL[fx.ft],rc=TCOL[1-fx.ft],figs=[],T=PICK_T,arr=T+(fx.out?.25:-.25),t0=.3;
  const side=w=>[w[0]+(w[0]>wp(BASES[0])[0]-.1?.14:-.14),w[1]+.1];
  for(const k in FIELD){if(k==='C')continue;let p=wp(FIELD[k][2]),run=null;
    if(k===cov){const f=Math.min(1,t/.8);p=lerp(wp(FIELD[k][2]),side(wp(B)),f);if(f<1)run=t*Math.PI*1.5+1}
    figs.push(fig(p[0],p[1],fc,{lab:fName(k,fx.ft),run,glove:1,role:roleAt(k,fx.ft)}))}
  fx.b0.forEach((o,i)=>{if(!o)return;const bb=i+1,L=lerp(wp(BASES[bb]),wp(BASES[(bb+1)%4]),LEAD/BG);
    if(bb!==b){figs.push(fig(L[0],L[1]-.01,rc,{role:cX(o)}));return}
    const st=.15,f=Math.max(0,Math.min(1,(t-st)/(arr-st))),e=f*f*(3-2*f),p=lerp(L,wp(B),e*.96),out=fx.out&&t>=T+.02;
    figs.push(fig(p[0],p[1]-.01,rc,{lab:out?'아웃':'',op:out?.55:1,run:f>0&&f<1?t*Math.PI*1.8:null,role:cX(o)}))});
  if(t>=T-1.4){const B0=wp(B);figs.push(ump(B0[0]+(B0[0]>.1?.55:-.55),B0[1]-.08,t>=T+.02?(fx.out?'out':'safe'):null))}
  const P0=wp(FIELD.P[2]),G1=side(wp(B));let ball,trail=[];
  if(t<t0)ball={p:P0,Y:.45};else if(t<T){const g=(t-t0)/(T-t0);ball=flight(P0,G1,g,.15);for(let j=1;j<=6;j++)trail.push(flight(P0,G1,Math.max(0,g-j*.05),.15))}else ball={p:G1,Y:.45};
  return{cam:CAMS.def,figs:far(figs),lines:[],ball,trail}}
// 수비 장면 (높은 시점) — 틱 t의 위치
const PRE=1.6; // 0틱 타구가 홈에서 낙구 지점까지 날아가는 연출 시간(틱 이전)
// 송구 연출 시각: 클로스 플레이는 판정과 맞게 공 도착을 살짝 당기거나(아웃) 늦춤(세이프)
function throwVis(pl,th){const c=pl.closes.find(c=>c.base===th.b&&Math.abs(c.T-th.at)<1e-6),va=th.at+(c&&!c.near?(c.safe?.45:-.45):0),
  dur=th.self?hd(th.from,BASES[th.b%4]):hd(th.from,BASES[th.b%4])/thrOf(th.who),ts=Math.max(th.ft,va-dur);return{va,ts}}
// 아웃이 결정되어 보이는 순간: 공이 베이스에 (화면상) 닿는 때. 아슬아슬(near): 세이프는 주자가 닿는 순간, 아웃은 공이 닿는 순간
const closeCall=c=>c.near?(c.safe?c.a:c.T):c.safe?c.T:c.T-.45;
const outVis=(pl,x)=>{const c=pl.closes.find(c=>c.x===x);return c?closeCall(c):x.outT};
function sceneDef(df,t){
  const fd=df.fd,pl=df.pl,figs=[],lines=[],TH=pl?pl.throws.map(th=>({...th,...throwVis(pl,th)})):[];let hit=null,trail=[];
  // 날아간 구간은 홈→낙구 지점 직선, 떨어진 뒤 굴러간 구간은 칸을 따라
  const H0=wp(BASES[0]),Ld=wp(fd.land),fa=fd.tk?Math.min(1,t/fd.tk):Math.min(1,Math.max(0,(t+PRE)/PRE)),roll=[];
  for(let i=fd.d;i<=Math.min(FS,fd.d+Math.min(fd.fly?FLY_ROLL:99,Math.max(0,Math.floor(Math.min(t,fd.t))-fd.tk)));i++)roll.push(wp(fd.path[i]));
  lines.push({pts:[H0,lerp(H0,Ld,fa)],op:.55});if(roll.length>1)lines.push({pts:roll,op:.85});
  const mv=(a,b,f)=>lerp(wp(a),wp(b),Math.max(0,Math.min(1,f))),near=B=>{const w=wp(B);return[w[0]+(w[0]>wp(BASES[0])[0]-.1?.12:-.12),w[1]+.08]};
  // 연출용 출발: 판정상 반응(REACT) 뒤 도착 시각은 그대로 두고, 공이 뜨는 순간부터 천천히 움직이기 시작
  const S0=fd.tk?.3:-PRE*.6,vf=n=>n?Math.min(1,Math.max(0,(t-S0)/(REACT+n-S0))):1;
  for(const k in FIELD){const isC=k==='C',CB=[H0[0]+.2,H0[1]-.26],st=FIELD[k][2];let p=isC?CB:wp(st),run=null,wind=null;
    if(k===fd.who){const n=hd(st,fd.pos),f=vf(Math.max(0,n-(fd.ext||0)));p=lerp(wp(st),wp(fd.pos),f);if(n&&f>0&&f<1)run=t*Math.PI*1.5;
      // 송구 준비 동작: 공을 잡은 뒤 던지기 전까지 던질 쪽으로 내딛으며 팔을 뒤로 뺌(판정 시각은 그대로)
      const w0=fd.t,w1=fd.caught?fd.t+(fd.tag!=null?fd.tag:TAG_HOLD):fd.tt,th=TH.find(x=>x.who===k&&!x.self);
      if(th&&w1-w0>.2&&t>=w0&&t<w1+.15){const g=Math.min(1,(t-w0)/(w1-w0));p=lerp(wp(fd.pos),wp(BASES[th.b%4]),.07*g);wind=g;run=null}}
    // 포수: 홈 송구를 받으러 홈 플레이트 앞쪽으로 나옴
    if(isC)for(const th of TH)if(th.cov&&th.cov.k==='C'&&th.b%4===0){const f=Math.max(0,Math.min(1,(t-(th.va-1.3))/.8));p=lerp(CB,[H0[0]+.14,H0[1]-.1],f);if(f>0&&f<1)run=t*Math.PI*1.5+2}
    for(const th of TH)if(!isC&&th.cov&&th.cov.k===k){const n=hd(st,BASES[th.b%4]);if(n){const f=vf(n);p=lerp(wp(st),near(BASES[th.b%4]),f);if(f>0&&f<1)run=t*Math.PI*1.5+2}}
    // 공을 들고 직접 뛰는 수비수
    for(const th of TH)if(th.self&&th.who===k&&t>th.ts){const f=(t-th.ts)/Math.max(.1,th.va-th.ts);p=isC&&th.from===BASES[0]?lerp([H0[0]+.14,H0[1]-.1],wp(BASES[th.b%4]),Math.min(1,f)):mv(th.from,BASES[th.b%4],f);if(f<1)run=t*Math.PI*1.5}
    figs.push(fig(p[0],p[1],TCOL[pt()],{lab:fName(k,pt()),chase:k===fd.who,run,wind,glove:1,role:roleAt(k,pt())}))}
  if(pl)for(const x of pl.rs){
    const ld=x.lead||0,rn=x.run||RUN,tot=BG*rn*(x.fin-x.cur)-ld*rn,at=tt=>{const dd=ld+Math.max(0,Math.min(tot,tt-x.st))/rn,k=Math.min(Math.floor(dd/BG),3),f=(dd-BG*k)/BG;return lerp(wp(BASES[(x.cur+k)%4]),wp(BASES[(x.cur+k+1)%4]),f)};
    const ov=x.out?outVis(pl,x)+.02:1e9,out=t>=ov,arr=x.st+tot;let p=at(Math.min(t,ov));
    // 번개처럼: 플래시 둘레 오라, 달리는 동안 뒤로 노란 잔상
    const isF=pX(x.k)==='flash'&&(x.dash||G.bsa&&G.bsa.flash)&&!x.bat;
    if(x.dash&&t>x.st&&t<arr+.3){const d=Math.max(.04,(arr-x.st)/9);for(let i=5;i>=1;i--){const q=at(t-d*i);if(t-d*i<x.st)continue;figs.push(fig(q[0],q[1]+.005,['#ffd21a','#fff3a0'],{op:.42-i*.07}))}}
    // 홈인한 주자: 덕아웃(3루 쪽 뒤) 방향으로 걸어 나가며 사라짐
    if(x.fin>=4&&!x.out&&t>arr){const g=(t-arr)/.5;if(g>=1)continue;const D=wp(BASES[3]);p=[H0[0]+(D[0]-H0[0])*.22*g,H0[1]+(D[1]-H0[1])*.22*g-.25*g];figs.push(fig(p[0],p[1]-.01,TCOL[bt()],{op:1-g,run:t*Math.PI*1.2,role:cX(x.k)}));continue}
    figs.push(fig(p[0],p[1]-.01,TCOL[bt()],{aura:isF&&!out,lab:out?'아웃':'',op:out?.55:1,run:!out&&t>x.st&&t<arr?t*Math.PI*1.5+x.cur:null,role:cX(x.k)}))}
  if(fd.caught){
    // 잡힌 공: 타자는 1루로 뛰다가 잡히는 순간 아웃. 태그업이 없으면 주자는 리드했다가 귀루
    if(!pl){const b0=df.b0||[0,0,0],ret=Math.max(0,Math.min(1,(t-fd.t)/2));
      for(let i=1;i<=3;i++)if(b0[i-1]){const lead=.22*(t<fd.t?Math.min(1,t/2):1-ret),p=lerp(wp(BASES[i]),wp(BASES[(i+1)%4]),lead);figs.push(fig(p[0],p[1]-.01,TCOL[bt()],{run:t>fd.t&&ret<1?t*Math.PI*1.5+i:null,role:cX(b0[i-1])}))}}
    const g=Math.min(Math.max(0,t-BAT_DELAY),fd.t-BAT_DELAY)/(BG*RUN),p=lerp(H0,wp(BASES[1]),Math.max(0,Math.min(1,g))),out=t>=fd.t;
    figs.push(fig(p[0],p[1]-.01,TCOL[bt()],{lab:out?'아웃':'',op:out?.55:1,run:!out&&t>BAT_DELAY?t*Math.PI*1.5:null,role:cX(batKey())}))}
  if(pl)for(const cp of pl.closes)if(t>=cp.T-2.4){const B0=wp(BASES[cp.base%4]);figs.push(ump(B0[0]+(B0[0]>.1?.55:-.55),B0[1]-.08,t>=closeCall(cp)+.02?(cp.safe?'safe':'out'):null))}
  // 공
  const ballAt=t=>{
    if(t<0){const f=clamp((t+PRE)/PRE);return{p:lerp(H0,Ld,f),Y:(fd.fly?.45:.25)*Math.sin(Math.PI*f)}}
    if(t<fd.tk)return{p:lerp(H0,Ld,t/fd.tk),Y:(fd.fly?1.6:.5)*Math.sin(Math.PI*t/fd.tk)+(fd.caught?.45*t/fd.tk:0)};
    if(t<fd.t||(t===fd.t&&!fd.caught&&!pl)){const i=Math.floor(t),f=t-i;return{p:lerp(wp(fd.at(i)),wp(fd.at(Math.min(i+1,fd.t))),f),Y:.05+.1*Math.abs(Math.sin(f*Math.PI))}}
    let bp=wp(fd.pos),Y=.45;
    for(const th of TH){const B=BASES[th.b%4];if(t<th.ts)return{p:wp(th.from),Y:.45};
      if(t<th.va){const f=(t-th.ts)/Math.max(.05,th.va-th.ts);return th.self?{p:mv(th.from,B,f),Y:.45}:flight(wp(th.from),wp(B),f,.12)}
      bp=wp(B)}
    return{p:bp,Y}};
  const ball=ballAt(t);for(let j=1;j<=7;j++)trail.push(ballAt(Math.max(fd.tk?0:-PRE,t-j*.07)));
  if(fd.caught&&t>=fd.t&&t<fd.t+.35)hit={p:wp(fd.pos),a:(t-fd.t)/.35};
  return{cam:CAMS.def,figs:far(figs),lines,ring:Ld,ball,trail,hit}}
