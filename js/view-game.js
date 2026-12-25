// 경기 화면: 무대·점수판·투구판·손패·버튼·연출·정보 창. 모두 gfx/ui로 그림
// 규칙 코드는 상태(G)를 바꾸고 render()만 부름 → gvSync()가 지금 보여 줄 연출(투구·타격·수비·견제·필살기 띠)을 정하고, 매 프레임 drawGame()이 그림
const UI={sheet:null,handP:null,btx:false,leg:false,quit:false};
const prefGet=k=>{try{return localStorage.getItem(k)==='1'}catch(e){return false}};
const PREF={lefty:prefGet('sbb-lefty'),stealKeep:prefGet('sbb-stlkeep')};
// 설정: 결과 자동 넘기기(기본 꺼짐)
const autoOn=()=>prefGet('sbb-auto'),TICK_MS=325;
// 경기 끝: 정규 이닝 이후 말 공격에서 홈이 앞서는 순간(끝내기), 또는 3아웃에 승부가 갈린 경우. 동점이면 연장
const finNow=()=>G.half===1&&G.inning>=G.inn&&G.score[1]>G.score[0]||G.outs>=3&&G.inning>=G.inn&&(G.half===1?G.score[0]!==G.score[1]||G.inning>=lastInn():G.score[1]>G.score[0]);
// 연출 상태. play: 지금 재생 중인 것, hud: 연출 중 점수판에 보일 값(판정 전)
const GV={play:null,hud:null,band:null,stamp:null,pop:null,inn:null,fx:[],shake:0,q:[],zoom:0,tgt:null,msg:''};
const now=()=>performance.now()/1000;
function gvReset(){Object.assign(GV,{play:null,hud:null,band:null,stamp:null,pop:null,inn:null,fx:[],shake:0,q:[],zoom:0,tgt:null,msg:''});UI.sheet=null;UI.quit=false;UI.leg=false;UI.handP=null}
// ── 연출 띄우기(규칙 코드에서도 부름)
function cutin(t,name,desc,done){SFX.special();if(reduced()){done&&done();return}GV.band={t,name,desc,done,at:now()};ui.inval()}
function outStamp(sub,three,big='아웃!',mini=false){if(reduced())return;GV.stamp={sub,big,mini,at:now()};if(!mini){GV.shake=1;burst(APP.VW/2,APP.VH*.42,'#ff5b6e',26,260)}ui.inval()}
function scorePop(t,from,to,hr){SFX.score(hr);if(reduced())return;GV.pop={t,from,to,hr,at:now()};ui.inval()}
function inningCut(kind,inn=G.inning,hf=G.half,sc=[...G.score]){if(reduced())return;const w=G.win!=null?G.win:sc[0]===sc[1]?-1:sc[0]>sc[1]?0:1,ni=hf===0?inn:inn+1,ex=ni>G.inn?'연장 ':'';GV.inn={kind,at:now(),t:kind==='end'?Math.max(0,w):hf===0?1:0,w,sc,nx:hf===0?`${ex}${inn}회 말 · ${TEAM[1]} 공격`:`${ex}${inn+1}회 초 · ${TEAM[0]} 공격`};ui.inval()}
let autoT=null;
function autoNext(ms){if(!autoOn()||!G||G.phase!=='result'||G.over)return;const R0=G.res;clearTimeout(autoT);autoT=setTimeout(()=>{if(G&&G.phase==='result'&&G.res===R0&&!G.over&&!UI.sheet&&!GV.play){next();try{netPump()}catch(e){}}},ms)}
function burst(x,y,c,n=16,v=200,g=300){if(reduced())return;for(let i=0;i<n;i++){const a=Math.random()*6.28,s=v*(.35+Math.random()*.8);GV.fx.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-v*.25,l:0,T:.45+Math.random()*.45,c:Array.isArray(c)?c[i%c.length]:c,r:2+Math.random()*3.5,g})}}
function confetti(){if(reduced())return;for(let i=0;i<70;i++)GV.fx.push({x:Math.random()*APP.VW,y:-10-Math.random()*160,vx:(Math.random()-.5)*60,vy:70+Math.random()*90,l:0,T:3+Math.random()*1.5,c:FANC[i%FANC.length],r:3+Math.random()*3,g:26,sq:1})}

// ── 지금 무엇을 보여 줄지
function gvSync(){
  if(!G)return;const R=G.phase==='result'&&G.res||null,p=GV.play;
  if(G.msg&&G.msg!==GV.msg&&!G.over&&!G.pickFx)ui.toast(G.msg);GV.msg=G.msg;
  if(G.pickFx){const fx=G.pickFx;G.pickFx=null;if(!reduced()&&!G.over){GV.play={k:'pick',fx,t:0,hold:0,R};GV.hud={outs:fx.o0,score:fx.s0,bases:fx.b0,balls:G.balls,strikes:G.strikes};GV.tgt=wp(BASES[fx.b]);return}if(fx.out)outStamp(`${BN[fx.b]} · 견제사`)}
  if(p){if(p.k==='pick')return;if(p.R===R)return;GV.play=null;GV.hud=null;GV.zoom=0}
  if(G.over){if(!G.endFx){G.endFx=1;const w=G.win!=null?G.win:G.score[0]===G.score[1]?-1:G.score[0]>G.score[1]?0:1;if(w===G.me||G.mode==='ai'&&w===G.me)confetti()}return}
  if(!R)return;
  // 결과: 필살기 띠 → 투구와 스윙 → (인플레이면) 수비 → 결과 글씨
  if(!R.cutDone){R.cutDone=true;const q=[];if(R.bsp&&!R.bspShown)q.push([bt(),PLAYERS[R.bsp].sp,PLAYERS[R.bsp].sd]);if(R.psp)q.push([pt(),SP[R.psp].n,SP[R.psp].d]);
    if(q.length&&!reduced()){GV.hud=R.pre||null;const me=GV.play={k:'cut',R},go=()=>{if(GV.play!==me)return;const x=q.shift();if(!x){GV.play=null;return gvSync()}cutin(x[0],x[1],x[2],go)};return go()}}
  if(!R.fxDone&&!R.pick&&R.call&&!reduced()){R.fxDone=true;GV.hud=R.pre||null;GV.play={k:'pitch',R,t:0};return}
  if(R.def&&!R.def.shown){R.def.shown=1;return playField(R.def,true)}
  if(!R.shown){R.shown=1;GV.hud=null;if(!R.def&&R.s0){const b=1-pt(),n=G.score[b]-R.s0[b];if(n>0)scorePop(b,[...R.s0],[...G.score],R.end==='홈런')}autoNext(R.def?1200:1700)}}
// ── 투구 → 스윙 → 맞는 순간
const PITCH_T=[0,.46,.6,.78];
function stepPitch(p,dt){
  const R=p.R,L=APP.L,T0=.34,T=T0+PITCH_T[PITCHES[R.pk].t],sw=R.a.type==='swing',t0=p.t;p.t+=dt;p.T0=T0;p.T=T;const hitT=T,cross=(x)=>t0<x&&p.t>=x;
  if(sw&&cross(T-.15))p.sw=p.t;
  if(cross(hitT)){const c=cellC(L,G.pend.r,G.pend.c);p.hit=1;
    if(R.call==='X'){sfxFile('bat');GV.shake=1.2;burst(c[0],c[1],['#fff','#ffe169','#ffb02e'],R.inplay&&R.inplay.hr?46:28,R.inplay&&R.inplay.hr?430:330)}
    else if(R.call==='F'){sfxFile('bat',0,.45);GV.shake=.5;burst(c[0],c[1],['#fff','#9cc3ff'],14,210)}
    else{SFX.mitt();burst(c[0],c[1],['#ffffff','#e8d2b0'],8,110)}}
  const end=R.call==='X'?(R.inplay&&R.inplay.hr?1.5:.62):.5;
  if(R.call==='X'&&R.inplay&&R.inplay.hr&&cross(T+.75)){burst(APP.VW*.3,L.grid.y-120,FANC,26,230);burst(APP.VW*.72,L.grid.y-150,FANC,26,230)}
  if(p.t>=T+end){GV.play=null;gvSync()}}
// ── 수비 장면 재생: 판정 순간 느리게·확대, 아웃마다 도장, 득점 순간 점수판
function playField(df,first){
  const pl=df.pl,TH=pl?pl.throws.map(th=>throwVis(pl,th)):[],end=Math.max(df.fd.t,...TH.map(v=>v.va),...(pl?pl.rs.map(x=>x.arr):[0]))+.6,tf=df.fd.t,cg=df.fd.caught&&!(pl&&pl.closes.length),cl=pl&&pl.closes[0]||(cg?{T:tf}:null),T=cl?(cl.x?closeCall(cl):cl.T):0;
  const F=FIELD[df.fd.who][0],stamps=[];if(df.fd.caught)stamps.push({T:tf,big:'아웃!',sub:`${F} ${df.tr==='N'?'직선타':'플라이'} 아웃`});
  if(pl)pl.outs.forEach(o=>{const n=stamps.length,x=o.x;stamps.push({T:outVis(pl,x)+.02,big:n?(df.fd.caught?'더블 플레이!':'병살!'):'아웃!',sub:x.bat?`${BN[o.base%4]} · 타자 아웃`:df.fd.caught?`${BN[o.base%4]} · 태그업 주자 아웃`:`${BN[o.base%4]} 포스 아웃`})});
  const bat=1-pt(),runs=Math.max(0,G.score[bat]-(df.s0?df.s0[bat]:G.score[bat])),sc=pl?pl.rs.filter(x=>x.fin>=4&&!x.out).map(x=>({T:x.st+BG*x.run*(x.fin-x.cur)-(x.lead||0)*x.run,dash:x.dash})).sort((a,b)=>a.T-b.T).map((o,i)=>({...o,ok:i<runs})).filter(o=>o.ok||o.dash):[];
  GV.tgt=cl?wp(cg?df.fd.pos:BASES[cl.base%4]):null;GV.zoom=0;
  GV.hud=first&&df.o0!=null&&!reduced()?{outs:df.o0,score:[...df.s0],bases:df.b0,balls:df.k0[0],strikes:df.k0[1]}:null;
  const p=GV.play={k:'def',df,first,t:df.fd.tk?0:-PRE,hold:0,end:cl?Math.max(end,T+1.2):end,cl,cg,T,stamps,sc,si:0,ri:0,bat,R:G.res};if(reduced()){p.t=p.end;GV.play=null;gvSync()}ui.inval()}
function stepDef(p,dt){
  const{cl,T,cg,first}=p;let nt=p.t;if(p.hold>0)p.hold-=dt*1000;else{const slow=cl&&p.t>T-1.1&&p.t<T+.02;nt=Math.min(p.end,p.t+dt*1000/TICK_MS*(slow?(cg?.35:.22):1));if(cl&&p.t<T+.02&&nt>=T+.02)p.hold=first?(cg?750:900):450}
  p.t=nt;p.close=!!cl&&nt>T-1.1&&(nt<T+.02||p.hold>0);
  while(p.ri<p.sc.length&&nt>=p.sc[p.ri].T){const o=p.sc[p.ri++];if(GV.hud&&first){const s0=[...GV.hud.score],s=[...s0];if(o.ok)s[p.bat]++;GV.hud={...GV.hud,score:s};scorePop(p.bat,s0,s,!!o.dash)}}
  while(p.si<p.stamps.length&&nt>=p.stamps[p.si].T){const S=p.stamps[p.si++];outStamp(S.sub,'',S.big,!first);if(GV.hud)GV.hud={...GV.hud,outs:GV.hud.outs+1}}
  if(nt>=p.end&&p.hold<=0){GV.play=null;GV.hud=null;GV.last={df:p.df,t:p.end,R:p.R};if(first)gvSync()}}
function stepPick(p,dt){const T=PICK_T,END=T+.35,fx=p.fx;if(p.hold>0)p.hold-=dt;else{const slow=p.t>T-.5&&p.t<T+.02,nt=Math.min(END,p.t+dt*(slow?.4:1));if(p.t<T+.02&&nt>=T+.02)p.hold=.7;p.t=nt}
  p.close=p.t>T-.5&&(p.t<T+.02||p.hold>0);if(p.t>=T+.02&&!p.called){p.called=1;SFX.mitt();if(fx.out){outStamp(`${BN[fx.b]} · 견제사`);GV.hud={...GV.hud,outs:GV.hud.outs+1,bases:GV.hud.bases.map((o,i)=>i===fx.b-1?0:o)}}}
  if(p.t>=END&&p.hold<=0){GV.play=null;GV.hud=null;gvSync()}}
function gvStep(dt){const p=GV.play;if(p&&!GV.band){if(p.k==='pitch')stepPitch(p,dt);else if(p.k==='def')stepDef(p,dt);else if(p.k==='pick')stepPick(p,dt)}
  if(GV.band&&now()-GV.band.at>1.15){const d=GV.band.done;GV.band=null;d&&d()}
  for(const q of GV.fx){q.l+=dt;q.vy+=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt}GV.fx=GV.fx.filter(q=>q.l<q.T);GV.shake=Math.max(0,GV.shake-dt*4.2);
  if(GV.play||GV.band||GV.fx.length||GV.shake>0||GV.stamp||GV.pop||GV.inn)ui.inval()}

// ── 배치. 세로: 무대가 화면 전체 · 가로(휴대폰): 왼쪽 정보, 가운데 무대, 오른쪽 손패
function gameLayout(){
  const{VW,VH,mode}=APP;if(mode==='land'){const w=Math.min(352,VW*.42),lx=Math.min(260,VW*.28),x=lx+12+Math.max(0,(VW-lx-w-300)/4),gs=Math.min(232,VH*.53),rx=x+w+12;
      return{land:1,st:{x,y:0,w,h:VH},k:w/390,grid:{x:x+(w-gs)/2,y:VH-gs-14,s:gs},fy:VH-gs-30,info:{x:8,y:8,w:lx,h:VH-16},pan:{x:rx,y:8,w:VW-rx-8,h:VH-16},hand:{x:rx+(VW-rx-8)/2,y:VH-112,w:VW-rx-20},act:{x:rx,y:VH-46,w:VW-rx-8},hint:{x:rx,w:VW-rx-8,y:VH-52}}}
  const gs=clamp(VH*.335,226,VW*.72),gy=VH-216-gs;return{st:{x:0,y:0,w:VW,h:VH},k:1,grid:{x:(VW-gs)/2,y:gy,s:gs},fy:gy-14,hand:{x:VW/2,y:VH-151,w:VW-30},act:{x:10,y:VH-46,w:VW-20},hint:{x:12,w:VW-24,y:VH-52}}}
const cellC=(L,r,c)=>{const u=L.grid.s/N;return[L.grid.x+(c+.5)*u,L.grid.y+(r+.5)*u,u]};

// ── 무대(구장·선수)
function drawFigs(S,o={}){
  const c=S.cam,def=c===CAMS.def,tags=[];
  // 땅에 붙은 것: 점선, 낙구 지점
  for(const l of S.lines)for(let i=0;i+1<l.pts.length;i++){const a=l.pts[i],b=l.pts[i+1],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.17));for(let j=0;j<n;j++){const p=lerp(a,b,(j+.5)/n),q=P3(p[0],p[1],0,c),s=q[2]*.035;gx.rect(q[0]-s,q[1]-s*.6,s*2,s*1.2,{r:s,c:'#fff',a:l.op})}}
  if(S.ring){const q=P3(S.ring[0],S.ring[1],0,c),w=q[2]*.4*(1+.08*Math.sin(gx.t*8));gx.at(q[0],q[1],{sy:.36,sx:1},()=>gx.rect(-w,-w,w*2,w*2,{r:w,c:'#ffffff22',b:'#fff',bw:3}))}
  for(const f of S.figs){const[x,y,s]=P3(f.X,f.Z,0,c),k=figK(s,c)*(o.k||1);
    if(f.t==='u'){gx.rect(x-k*.32,y-k*.08,k*.64,k*.17,{r:k*.09,c:'#000',a:.3});umpSpr(x,y,k,f.call);if(f.call)tags.push(()=>gx.text(f.call==='safe'?'세이프':'아웃',x,y-k*1.4,{s:Math.max(12,k*.38),f:'d',w:700,al:.5,c:f.call==='safe'?'#7df0b0':'#ff8d86',st:'#0d1626',sw:3}));continue}
    const run=f.run,hop=run!=null?Math.abs(Math.sin(run))*k*.16:f.wind!=null&&f.wind<1?Math.abs(Math.sin(f.wind*6.283))*k*.12:Math.max(0,Math.sin(gx.t*2.1+f.X*5+f.Z*3))*k*.014;
    gx.rect(x-k*.32,y-k*.08,k*.64,k*.17,{r:k*.09,c:'#000',a:.32*f.op*(1-hop/k)});
    if(f.aura){gx.glow(x,y-k*.5,k*.95,'#ffd21a',.55+.25*Math.sin(gx.t*14));for(let i=0;i<3;i++){const a=gx.t*5+i*2.1;gx.at(x+Math.cos(a)*k*.38,y-k*.55+Math.sin(a)*k*.5,{r:a},()=>gx.rect(-1,-k*.12,2,k*.24,{r:1,c:'#fff6b0'}))}}
    const pw=o.wind&&f.k==='P'?o.wind:0;gx.at(x,y-hop,{r:(run!=null?Math.sin(run)*.13:f.wind!=null?-.12*f.wind:0)-pw*.22,a:f.op,sy:1+(run!=null?.03*Math.cos(run*2):0)},()=>pawnSpr(0,0,k,{col:f.col,role:f.role,mode:SKIN.on,glove:f.glove}));
    if(f.wind!=null){const w=Math.max(18,k*.8),h=5,bx=x-w/2,by=y-k*1.3;gx.rect(bx-1.5,by-1.5,w+3,h+3,{r:4,c:'#0d1626'});gx.rect(bx,by,w*Math.min(1,f.wind),h,{r:2.5,c:f.wind>=1?'#7df0b0':'#ffe169'})}
    if(f.lab)tags.push(()=>nameTag(x,y,k,f.lab,f.role))}
  if(S.hit){const q=P3(S.hit.p[0],S.hit.p[1],.45,c),r=q[2]*(.15+.7*S.hit.a);gx.rect(q[0]-r,q[1]-r,r*2,r*2,{r,c:'#ffffff00',b:'#ffe169',bw:4*(1-S.hit.a)+1,a:1-S.hit.a})}
  if(S.ball){const b=S.ball,g=P3(b.p[0],b.p[1],0,c),q=P3(b.p[0],b.p[1],b.Y,c),r=Math.max(4,q[2]*.085);gx.rect(g[0]-r*.9,g[1]-r*.35,r*1.8,r*.7,{r:r*.4,c:'#000',a:.35});(S.trail||[]).forEach((T,i)=>{const w=P3(T.p[0],T.p[1],T.Y,c),z=r*(1-i*.11);if(Math.hypot(w[0]-q[0],w[1]-q[1])>1)gx.rect(w[0]-z,w[1]-z,z*2,z*2,{r:z,c:'#fff',a:.42-i*.055})});drawBall(q[0],q[1],r*1.15,gx.t*14)}
  tags.forEach(f=>f())}
// 이름표: 어두운 이름판, 왼쪽 끝에 역할군 색 띠. '아웃'은 글자만
function nameTag(x,y,k,lab,role){if(lab==='아웃'){gx.text(lab,x,y+7,{s:11,f:'h',w:700,al:.5,c:'#ff8d86',st:'#0d1626',sw:2.4});return}const s=clamp(9+(k-14)*.05,9.5,11),ts={s,f:'h',w:700,c:'#fff'},w=gx.tw(lab,ts)+s*1.1,h=s*1.5,X=clamp(x,w/2+3,397-w/2)-w/2,Y=y+k*.13;gx.rect(X,Y,w,h,{r:h*.32,c:'#0d1626',a:.84});if(role&&RCOL[role])gx.rect(X,Y,3.5,h,{r:1.7,c:RCOL[role]});gx.text(lab,X+w/2+(role?1.2:0),Y+h/2+.4,{...ts,al:.5})}
const stageXf=(L,def)=>{const st=L.st,z=st.w/400,oy=def?(L.land?st.h*.5-250*z:st.h*.47-270*z):L.fy-200*z;return{oy,win:[0,-oy/z,400,(st.h-oy)/z]}};
function drawStage(L){
  const st=L.st,z=st.w/400,p=GV.play,R=G.phase==='result'&&G.res||null,last=GV.last&&GV.last.R===R?GV.last:null;
  const def=p&&(p.k==='def'||p.k==='pick')||!p&&R&&(R.def||R.pick);L.def=def;
  let S,cam;if(p&&p.k==='pick')S=scenePick(p.fx,p.t);else if(p&&p.k==='def')S=sceneDef(p.df,p.t);else if(def&&R.def)S=sceneDef(R.def,last?last.t:1e3);else if(def)S=scenePick(R.fx,PICK_T+.35);else S=sceneBat(GV.hud&&GV.hud.bases?{bases:GV.hud.bases,nolead:R&&R.pre?R.pre.nolead:0}:null);
  if(p&&!GV.wasP)GV.zoom=GV.zoom||0;GV.wasP=!!p;cam=S.cam;const zt=p&&p.close?(p.k==='def'&&!p.first?.28:.85):0;GV.zoom+=(zt-GV.zoom)*(1-Math.exp(-gx.dt*8));if(Math.abs(zt-GV.zoom)>.004)ui.inval();
  const{oy,win}=stageXf(L,def),px=gx.S*gx.dpr*z;
  // 수비 장면으로 바뀔 때 멈칫하지 않게 배경을 미리 그려 둠
  if(!def&&GV.warm!==THEME()+gx.S){GV.warm=THEME()+gx.S;drawStadium(CAMS.def,stageXf(L,true).win,{px,fine:1,warm:1})}
  gx.save();gx.clip(st.x,st.y,st.w,st.h);const sh=GV.shake>0?GV.shake*5:0;gx.move(st.x+Math.sin(gx.t*71)*sh,oy+Math.cos(gx.t*83)*sh);gx.zoom(z);
  if(def&&GV.zoom>.004&&GV.tgt){const q=P3(GV.tgt[0],GV.tgt[1],0,cam),s=1+GV.zoom;gx.move(200+(q[0]-200)*(1-GV.zoom*.55),q[1]);gx.zoom(s);gx.move(-q[0],-q[1])}
  drawStadium(cam,win,{px,fine:def,cheer:def&&p?1:R&&R.shown?.45:.1});const wind=p&&p.k==='pitch'?(p.t<.34?easeIO(p.t/.3):Math.max(-.9,1-(p.t-.34)*13)*(p.t<.8?1:0)):0;drawFigs(S,{wind});
  if(!def&&!(p&&p.k==='pitch'))drawBatter(p);gx.restore();
  // 위아래 어두운 띠(글자가 잘 보이게)
  gx.rect(st.x,0,st.w,130*L.k,{c:'#050c1c',c2:'#050c1c00',a:.55});if(!L.land)gx.rect(0,st.h-230,st.w,230,{c:'#050c1c00',c2:'#050c1c',a:.78})}
// 타석의 타자. 스윙하면 배트가 화면을 가로질러 돌아 나감
function drawBatter(p){
  const R=rhb(),col=TCOL[bt()],role=cX(batKey()),mode=SKIN.on;let e=0,vis=0;if(p&&p.k==='pitch'&&p.sw){const t=(p.t-p.sw)/.2;e=t<1?easeIO(t):t<2.6?1:1;vis=t<1.15?1:0}
  const L=APP.L,z=L.st.w/400,by=(L.grid.y+L.grid.s)/z-(200*z>0?(L.fy-200*z)/z:0)+44,b=Math.sin(gx.t*2.3)*(e?0:1);gx.save();if(!R){gx.move(400,0);gx.zoom(-1,1)}gx.move(2,by);gx.zoom(.62);
  gx.at(0,0,{sy:1+b*.006,r:e*.05},()=>gx.img(batterSpr(col,role,mode),-140,-450));
  const hx=112+e*30,hy=-262+b*3+e*46,a=-.32+b*.025+e*2.35;
  if(vis&&e>.08)for(let i=5;i>=1;i--){const ee=Math.max(0,e-i*.11),aa=-.32+ee*2.35;gx.at(112+ee*30,-262+ee*46,{r:aa,a:.34-i*.055},()=>gx.img(batSpr(),-30,-282))}
  gx.at(hx,hy,{r:a},()=>gx.img(batSpr(),-30,-282));gx.at(8+e*6,-318+e*20,{r:e*.42},()=>gx.img(armSpr(col),4,-12));gx.at(hx,hy,{r:a*.7},()=>gx.img(handSpr(),-30,-38));gx.restore()}

// ── 위쪽: 점수판, 투수 체력, 지금 차례, 미션, 타자
function drawHud(L){
  const V=GV.hud||{outs:G.outs,score:G.score,bases:G.bases,balls:G.balls,strikes:G.strikes},k=L.k;gx.save();gx.move(L.st.x,0);gx.zoom(k);
  ui.panel(8,8,316,56,'navy',{r:13,d:3,flat:1});
  for(const t of[0,1]){const y=11+t*25.5,at=bt()===t;gx.save();gx.rect(12,y,146,24,{r:7,c:at?'#ffffff24':'#ffffff0c'});gx.rect(12,y,6,24,{r:3,c:lighten(TCOL[t][0],.15)});gx.text(TEAM[t],25,y+12.5,{s:14,f:'h',w:700,c:'#fff'});if(t===G.me&&G.mode!=='x')gx.rect(54,y+9.5,5,5,{r:2.5,c:PAL.gold});
    // 기세: 10칸마다 필살기 한 번
    const m=ui.a('mo'+t,G.mo[t],8),full=G.mo[t]>=MO_NEED,w=56;gx.rect(64,y+7.5,w,9,{r:4.5,c:'#050b18'});gx.rect(65,y+8.5,Math.max(0,(w-2)*m/MO_MAX),7,{r:3.5,c:full?'#ffe169':'#8fc4ff',c2:full?'#f79a0a':'#2f7be0'});for(const q of[10,20])gx.rect(64+w*q/MO_MAX-.6,y+7.5,1.2,9,{c:'#050b18'});if(full)gx.glow(64+(w-2)*m/MO_MAX,y+12,13,'#ffd84a',.5+.3*Math.sin(gx.t*5));
    const s=V.score[t],e=ui.spr('sc'+t+s,1,340,13,1.7);gx.at(142,y+12.5,{s:e},()=>gx.text(s,0,0,{s:21,f:'h',w:700,al:.5,c:'#ffe169'}));gx.restore()}
  // 이닝과 주자
  gx.rect(162,13,1.5,46,{c:'#ffffff26'});gx.text(`${G.inning}`,180,24,{s:22,f:'d',w:700,al:.5,c:'#fff'});gx.text(G.half?'회말':'회초',201,25,{s:11.5,f:'h',w:700,al:.5,c:'#ffd84a'});
  const base=(x,y,on)=>gx.at(x,y,{r:Math.PI/4,s:ui.spr('bs'+x,on?1.12:1)},()=>gx.rect(-6,-6,12,12,{r:2,c:on?'#ffe169':'#0a1428',c2:on?'#f7a90a':'#0a1428',b:on?'#fff':'#7f97c4',bw:1.6}));base(191,43,V.bases[1]);base(178,53.5,V.bases[2]);base(204,53.5,V.bases[0]);
  gx.rect(220,13,1.5,46,{c:'#ffffff26'});[['B',V.balls,3,'#35d07f'],['S',V.strikes,2,'#ffc61e'],['O',Math.min(2,V.outs),2,'#ff4d5e']].forEach(([n,v,m,c],i)=>{const y=19.5+i*16.4;gx.text(n,232,y+.5,{s:12.5,f:'d',w:700,al:.5,c:'#cfe0fb'});for(let j=0;j<m;j++){const on=j<v,x=247+j*15.5;if(on)gx.glow(x,y,12,c,.6);gx.rect(x-5.4,y-5.4,10.8,10.8,{r:5.4,c:on?lighten(c,.35):'#0a1428',c2:on?c:'#0a1428',b:on?'#fff':'#5a709c',bw:1.3})}});
  if(V.outs>=3)gx.text('3아웃',306,52.5,{s:9.5,f:'h',w:700,al:.5,c:'#ff8d86'});
  ui.btn('quit',336,10,46,46,'',{st:'dark',r:12,d:3,icon:(x,y,s,c)=>drawIcon('exit',x,y,25,c,2.5),fn:()=>{UI.quit=true}});
  // 투수 체력
  const sv=seenSta(),sg=stgOf(sv),t=pt(),Q=PCARDS[G.pk[t]],y=71,nm={s:15.5,f:'d',w:700,c:'#fff',k:.16},nw=gx.tw(Q.n,nm),bw=58,pw=nw+bw+76,sa=ui.a('sta'+t,sv,7),c=['#46d98f','#ffc61e','#ff4d5e'][sg];ui.panel(8,y,pw,27,'glass',{r:9,flat:1});gx.rect(8,y,5,27,{r:2.5,c:lighten(TCOL[t][0],.15)});gx.text(Q.n,20,y+13.5,nm);const bx=28+nw;gx.rect(bx,y+8.5,bw,10,{r:5,c:'#050b18'});gx.rect(bx+1.2,y+9.7,Math.max(0,(bw-2.4)*sa/STA_MAX),7.6,{r:3.8,c:lighten(c,.35),c2:c});gx.text(`${sv} ${STG[sg]}`,bx+bw+6,y+14,{s:12,f:'h',w:700,c});
  // 지금 차례
  const act=G.over?'경기 종료':G.phase==='pitch'?`${TEAM[pt()]} 투구`:G.phase==='bat'||G.phase==='zan'?`${TEAM[bt()]} 타격`:'판정',my=G.phase==='pitch'&&human(pt())||(G.phase==='bat'||G.phase==='zan')&&human(bt());ui.panel(16+pw,y,374-pw-8,27,'glass',{r:9,flat:1});gx.text(my?`내 차례 · ${act}`:act,16+pw+(366-pw)/2,y+14,{s:12.5,f:'h',w:700,al:.5,c:my?'#ffe169':'#e6efff',max:354-pw});gx.restore();
  // 미션과 타자
  if(G.over||L.def)return;const P0=L.land?{x:L.pan.x,y:L.pan.y,w:L.pan.w}:{x:8,y:106,w:VWc()-68},M=G.mis;let Y=P0.y;
  if(M&&M.pick){const X=MISSIONS[M.pick],dn=hideP()?G.pv.done:!!M.done,mk=`<b class="gold">${dn?'미션 달성!':'투수 미션'}</b> <b>${X.n}</b><br>${X.d} → ${kwFmt(X.rw)}`,h=ui.richH(mk,P0.w-24,{s:11.8,dark:1})+11;ui.panel(P0.x,Y,P0.w,h,'glass',{r:10,flat:1});gx.rect(P0.x,Y+5,3.5,h-10,{r:2,c:dn?'#46d98f':PAL.gold});ui.rich(mk,P0.x+13,Y+5.5,P0.w-24,{s:11.8,dark:1});Y+=h+5}
  const bk=batKey(),P=PLAYERS[bk];if(P){const C=CLS[P.c],op=UI.btx,cw=op?52:36,tw=P0.w-cw-22,mk=`${op?`<b>타격</b> ${kwFmt(C.bat)} <b>수비</b> ${C.def}<br>`:''}<b class="blue">[${P.tr}]</b> ${kwFmt(P.td)}<br><b class="red">[${P.sp}]</b> ${op?kwFmt(P.sd):'<span class="muted">필살기 설명 보기</span>'}`,h=Math.max(cw*1.4+10,ui.richH(mk,tw,{s:11.8,dark:1})+32);
    ui.panel(P0.x,Y,P0.w,h,'glass',{r:10,flat:1});drawPCard(bk,P0.x+7,Y+5,cw,{sh:0});const x=P0.x+cw+15;gx.text(`${G.li[bt()]%9+1}번`,x,Y+15,{s:11.5,f:'h',w:700,c:'#a9bbd8'});gx.text(P.n,x+26,Y+15,{s:17,f:'d',w:700,c:'#fff',k:.16});ui.chip(`${C.n}`,x+36+gx.tw(P.n,{s:17,f:'d',w:700}),Y+15,{c:RCOL[P.c],s:10.5,r:5});if(G.lpos)gx.text(G.lpos[bt()][G.li[bt()]%9],P0.x+P0.w-9,Y+15,{s:11.5,f:'h',w:700,al:1,c:'#7fbcff'});ui.rich(mk,x,Y+26,tw,{s:11.8,dark:1});ui.hit('btx',P0.x,Y,P0.w,h,{fn:()=>{UI.btx=!UI.btx}});L.infoB=Y+h}}
const VWc=()=>APP.VW;

// ── 투구판
const hatch=()=>gx.sprite('hatch',40,40,g=>{rr(g,0,0,40,40,4);g.clip();g.fillStyle='rgba(234,0,41,.2)';g.fillRect(0,0,40,40);g.strokeStyle='rgba(255,120,120,.6)';g.lineWidth=3;for(let i=-4;i<9;i++){g.beginPath();g.moveTo(i*10,40);g.lineTo(i*10+40,0);g.stroke()}});
const dashRing=(c,f)=>gx.sprite('dr'+c+f,40,40,g=>{g.beginPath();g.arc(20,20,16.5,0,7);g.fillStyle=f;g.fill();g.setLineDash([5.2,3.4]);g.strokeStyle=c;g.lineWidth=2.4;g.stroke()});
function drawGrid(L){
  const{x,y,s}=L.grid,u=s/N,ph=G.phase,p=GV.play,R=ph==='result'?G.res:null,at=(q,r,c)=>q&&q.r===r&&q.c===c,gh={};let tgt=null,sh=null,arr=null,card=null,pv=null,mir=null;
  if(ph==='pitch'||ph==='bat')pv=G.prev&&G.prev.s;
  if(ph==='pitch'&&human(pt())&&G.draft.pk&&G.draft.r!=null){tgt=G.draft;sh=shownOf(G.draft)}
  if(ph==='bat'){sh=shownOf(G.pend);if(G.mode==='online'&&human(pt()))tgt=G.pend; // 내가 던진 공은 내 화면에만 도착 칸 표시
    // 구종마다 그 공이라면 받을 구속 변화 보정(tunnel()과 같은 규칙): [강화] 초록, [약화] 빨강
    for(const o of ghostsOf(G.pend))if(inG(o.r,o.c)){const m=tunnel(G.pend,o.k,1).m;(gh[o.r+','+o.c]=gh[o.r+','+o.c]||[]).push([o.z0?'도착':PITCHES[o.k].ab,m])}
    if(G.sel.ci!=null&&G.sel.r!=null)card={k:G.bs.hand[G.sel.ci],r:G.sel.r,c:G.sel.c,pin:!!G.bsa.needle}}
  const flying=p&&p.k==='pitch'&&!p.hit;
  if(R&&G.pend){sh=shownOf(G.pend);if(!flying&&!(p&&p.k==='cut'))arr=G.pend;if(R.a&&R.a.type==='swing')card={k:R.ck,r:R.a.r,c:R.a.c,pin:R.pin}}
  if(ph==='zan'){const z=G.zan,k=G.bs.hand[z.ci];sh=shownOf(G.pend);arr=G.pend;card={k,r:z.r,c:z.c};mir={p:pat(k).map(s=>[...s].reverse().join('')),r:z.r,c:N-1-z.c}}
  const hbc=ph==='pitch'?hbpC():(ph==='bat'||ph==='zan')&&G.pend?(G.pend.hbC!=null?G.pend.hbC:hbpC()):-1,ent=ui.age('grid'+G.pseq,.5);
  gx.rect(x-6,y-6,s+12,s+12,{r:12,c:'#0a1428',a:.5});gx.rect(x-6,y-6,s+12,s+12,{r:12,c:'#ffffff00',b:'#ffffff66',bw:1.6});
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){const X=x+c*u+1.3,Y=y+r*u+1.3,w=u-2.6,z=inZ(r,c),no=ph==='pitch'&&G.draft.pk&&!validS(r,c,G.draft.e),q=clamp(ent*6-(r+c)*.12);if(q<=0)continue;gx.save();gx.fade(q);
    gx.rect(X,Y,w,w,{r:4.5,c:z?'#ffffff':'#c9dcff',a:z?.4:.15});if(z)gx.rect(X,Y,w,w,{r:4.5,c:'#ffffff00',b:'#ffffff',bw:1.3,a:.75});if(c===hbc)gx.img(hatch(),X,Y,w,w);if(no)gx.rect(X,Y,w,w,{r:4.5,c:'#050b18',a:.55});gx.restore()}
  // 스윙 카드가 덮는 칸
  if(card&&card.k){const sx=ui.a('cdx',card.c,26),sy=ui.a('cdy',card.r,26),P=pat(card.k,card.pin),e=ui.spr('cd'+card.k+G.pseq+(R?'r':''),1,380,19,.5),pu=.78+.1*Math.sin(gx.t*5);gx.save();gx.clip(x-4,y-4,s+8,s+8);P.forEach((row,a)=>[...row].forEach((ch,b)=>{if(ch==='.')return;const cx=x+(sx+b-1+.5)*u,cy=y+(sy+a-1+.5)*u,w=(u-2)*e,D=ch==='D';gx.rect(cx-w/2,cy-w/2,w,w,{r:6,c:D?'#ffe15a':'#fff0b0',c2:D?'#f7a000':'#f2d68a',a:D?pu:.5});gx.rect(cx-w/2,cy-w/2,w,w,{r:6,c:'#ffffff00',b:D?'#fff7d6':'#ffe9a0',bw:D?2.4:1.5})}));gx.restore()}
  else{ui.a('cdx',3,99);ui.a('cdy',3,99)}
  if(mir)mir.p.forEach((row,a)=>[...row].forEach((ch,b)=>{const r=mir.r+a-1,c=mir.c+b-1;if(ch==='.'||!inG(r,c))return;const X=x+c*u+3,Y=y+r*u+3;gx.rect(X,Y,u-6,u-6,{r:6,c:ch==='D'?'#7fd0ff':'#cfeeff',a:.35});gx.rect(X,Y,u-6,u-6,{r:6,c:'#ffffff00',b:'#7fd0ff',bw:2.2})}));
  // 직전 공이 보인 칸, 후보, 보이는 공, 실제 공
  const same=pv&&sh&&at(pv,sh.r,sh.c);if(pv&&!same){const[cx,cy]=cellC(L,pv.r,pv.c);gx.img(dashRing('#5db4ff','rgba(47,143,224,.12)'),cx-u*.47,cy-u*.47,u*.94,u*.94)}
  for(const k in gh){const[r,c]=k.split(',').map(Number),g=gh[k],[cx,cy]=cellC(L,r,c),on=at(sh,r,c),up=g.filter(q=>q[1]>0).length,dn=g.filter(q=>q[1]<0).length,cl=up===g.length?'#46e08f':dn===g.length?'#ff6b5e':'#ffffff',d=u*.92;if(!on)gx.img(dashRing(cl,'rgba(10,20,40,.62)'),cx-d/2,cy-d/2,d,d);if(on)drawShown(cx,cy,u,same);const f=g.length>1?u*.265:u*.31;g.slice(0,3).forEach((q,i)=>gx.text(q[0],cx,cy+(i-(Math.min(3,g.length)-1)/2)*f*1.12,{s:f,f:'h',w:700,al:.5,c:q[1]>0?'#7df0b0':q[1]<0?'#ff9d93':'#fff',st:'#0a1428',sw:1.8,max:u*.86}))}
  if(sh&&!gh[sh.r+','+sh.c]&&!(p&&p.k==='pitch')){const[cx,cy]=cellC(L,sh.r,sh.c);drawShown(cx,cy,u,same)}
  const A=arr||tgt;if(A){const[cx,cy]=cellC(L,A.r,A.c);if(sh&&(sh.r!==A.r||sh.c!==A.c)&&(tgt&&!arr)){const[sx,sy]=cellC(L,sh.r,sh.c),n=7;for(let i=1;i<n;i++){const f=(i+(gx.t*2.4%1))/n;if(f<1)gx.rect(sx+(cx-sx)*f-2,sy+(cy-sy)*f-2,4,4,{r:2,c:'#ff5b6e',b:'#fff',bw:.8})}}if(tgt&&!arr)gx.glow(cx,cy,u*.75,'#ff2f49',.5+.2*Math.sin(gx.t*6));const e=ui.spr('arr'+G.pseq+A.r+A.c+(arr?1:0),1,420,18,.4);gx.at(cx,cy,{s:e},()=>{if(arr){gx.rect(-u*.4,-u*.4,u*.8,u*.8,{r:u*.4,c:'#ea0029',a:.9});drawBall(0,0,u*.3)}else drawBall(0,0,u*.32,gx.t*3)})}
}
function drawShown(cx,cy,u,same){const d=u*(.98+.05*Math.sin(gx.t*5)),c=same?'#5db4ff':'#ffffff';gx.glow(cx,cy,u*.8,c,.35);gx.rect(cx-d/2,cy-d/2,d,d,{r:d/2,c:'#0a142899',b:'#0a1428',bw:5.4});gx.rect(cx-d/2+1,cy-d/2+1,d-2,d-2,{r:d/2,c:'#ffffff00',b:c,bw:3.2})}
// 날아오는 공: 보이는 칸 쪽으로 오다가 끝에서 실제 칸으로 휨. 맞으면 튕겨 나감
function drawFlight(L,p,sh,u){
  const R=p.R,z=L.st.w/400,P=P3(...wp(FIELD.P[2]),.42,CAMS.bat),a=[L.st.x+P[0]*z+6*z,L.fy-200*z+P[1]*z],S=cellC(L,sh.r,sh.c),A=cellC(L,G.pend.r,G.pend.c);
  const pos=t=>{const f=clamp((t-p.T0)/(p.T-p.T0)),e=Math.pow(f,1.7),b=easeIO((f-.5)/.5),tx=S[0]+(A[0]-S[0])*b,ty=S[1]+(A[1]-S[1])*b;return[a[0]+(tx-a[0])*e,a[1]+(ty-a[1])*e-Math.sin(Math.PI*Math.min(1,f*1.15))*16*(PITCHES[R.pk].t-.4)*.6,(2.2+Math.pow(f,2.1)*u*.36)]};
  if(p.t<p.T0)return;if(!p.hit){const sp=['','#ff9aa5','#ffd48a','#a9d6ff'][PITCHES[R.pk].t];for(let i=9;i>=1;i--){const q=pos(p.t-i*.016);gx.rect(q[0]-q[2],q[1]-q[2],q[2]*2,q[2]*2,{r:q[2],c:sp,a:.34-i*.033})}const q=pos(p.t);gx.glow(q[0],q[1],q[2]*3,'#ffffff',.4);drawBall(q[0],q[1],q[2],gx.t*22);return}
  const t=p.t-p.T;if(t<.16){const r=u*(.4+t*9);gx.rect(A[0]-r,A[1]-r,r*2,r*2,{r,c:'#ffffff00',b:R.call==='X'?'#ffe169':'#fff',bw:5*(1-t/.16)+.5,a:1-t/.16})}
  if(R.call==='X'){const hr=R.inplay&&R.inplay.hr,T=hr?1:.5,f=clamp(t/T),dx=((A[0]-APP.VW/2)*-.35)+(rhb()?-30:30)*(hr?1:.6),X=A[0]+dx*f,Y=A[1]-(A[1]-(L.grid.y-170*L.k))*ease(f)-Math.sin(f*Math.PI)*(hr?70:16);const r=u*.36*(1-f*.82);for(let i=6;i>=1;i--){const g=Math.max(0,f-i*.03),x=A[0]+dx*g,y=A[1]-(A[1]-(L.grid.y-170*L.k))*ease(g)-Math.sin(g*Math.PI)*(hr?70:16);gx.rect(x-r,y-r,r*2,r*2,{r,c:'#ffe9a8',a:.3-i*.04})}if(f<1)drawBall(X,Y,r,gx.t*30);if(t<.12)gx.rect(L.st.x,0,L.st.w,APP.VH,{c:'#fff',a:.55*(1-t/.12)})}
  else if(R.call==='F'){const f=clamp(t/.45),d=rhb()?1:-1;drawBall(A[0]+d*f*190,A[1]-f*250+f*f*90,u*.34*(1+f*.7),gx.t*30,1-f*.6)}}

// ── 손패
function drawHand(L){
  if(GV.play||L.def)return;const pit=G.phase==='pitch'&&human(pt()),bat=G.phase==='bat'&&human(bt());if(!pit&&!bat||pit&&!G.mis.pick)return;
  const hand=pit?G.pc[pt()].hand:G.bs.hand,n=hand.length,sel=pit?G.draft.pi:G.sel.ci,key=(bat?'b':'p')+G.pseq;if(UI.handP!==key){UI.handP=key;UI.handT=gx.t;UI.newN=Math.min(n,(bat?G.bs.newN:G.pc[pt()].newN)||0);if(UI.newN>=n)sfxFile('shuffle');else for(let j=0;j<UI.newN;j++)sfxFile('slide',.2+j*.13)}
  const cw=L.land?74:82,ch=cw*HH/HW,sp=Math.min(cw*.82,(L.hand.w-cw)/Math.max(1,n-1)),pv=G.prev&&PITCHES[G.prev.pk].t,pub={};for(const e of G.rev||[])pub[e.k]=(pub[e.k]||0)+1;const P=ui.P(),order=hand.map((_,i)=>i);if(sel!=null)order.push(order.splice(sel,1)[0]);
  for(const i of order){const k=hand[i],id='hc'+i,o=i-(n-1)/2,on=sel===i,isN=i>=n-UI.newN,dl=reduced()?9:gx.t-UI.handT-(isN?.12+(i-(n-UI.newN))*.11:0),e=isN?backOut(dl/.34):ease(dl/.3);if(dl<.6)ui.inval();if(dl<=0)continue;const dr=P&&P.mode==='drag'&&P.hit.id===id,up=ui.spr('hu'+i,on?1:0,360,22);
    let x=L.hand.x+o*sp*(isN?1:.3+.7*e),y=L.hand.y+o*o*5-up*16,r=o*.075*(1-up*.7);if(isN){x+=(1-e)*170;y+=(1-e)*170;r+=(1-e)*.8}const z=(1+up*.09)*(ui.isDown(id)?.97:1);if(dr){x+=P.dx;y+=P.dy;r*=.3}
    const dt=pit&&G.prev?Math.abs(PITCHES[k].t-pv):1,shown=pub[k]>0;if(shown)pub[k]--;
    gx.save();gx.move(x,y);gx.rot(r);gx.zoom(z);if(on)gx.glow(0,0,cw*.95,'#ffd84a',.5+.15*Math.sin(gx.t*5));gx.rect(-cw/2+2,-ch/2+5,cw-4,ch,{r:10,c:'#050b18',soft:8,a:.5});if(on)gx.rect(-cw/2-3.5,-ch/2-3.5,cw+7,ch+7,{r:13,c:PAL.gold});const m=pit?mvOf(k):null,b=pit?baseMv(k):null;gx.img(pit?pitchSpr(k,m,null,m.up!==b.up||m.arm!==b.arm):swingSpr(k),-cw/2,-ch/2,cw,ch);
    if(dt===0)ui.chip('같은 구속',0,-ch/2-2,{al:.5,s:10,c:'#ff5b6e',c2:'#d8001f',b:'#fff'});else if(dt===2)ui.chip('터널링',0,-ch/2-2,{al:.5,s:10,c:'#46d98f',c2:'#0c9a58',b:'#fff'});if(shown)ui.chip('공개',cw/2-2,ch/2-4,{al:1,s:10,c:'#7a4fe0',b:'#fff'});
    ui.hit(id,-cw/2,-ch/2,cw,ch+40,{mute:0,fn:()=>gAct(pit?'pk':'card',i),drag:{end(q,ok){if(!ok||q.dy>-(L.land?70:APP.VH*.14))return;if(bat&&G.phase==='bat')act({t:'take',ci:i});else if(pit&&canPick())act({t:'pick',i});else if(pit)ui.toast('지금은 견제할 수 없어요.')}}});gx.restore();
    if(dr){const go=P.dy<-(L.land?70:APP.VH*.14),v=bat?'기다리기':canPick()?'견제':null;if(v)GV.tip={go,t:go?`놓으면 카드를 버리고 ${v}`:`위로 더 던지면 카드를 버리고 ${v}`}}}}

// ── 버튼과 안내
function drawControls(L){
  const p=GV.play,A=L.act,R=G.phase==='result'&&G.res||null,info=()=>APP.side?0:ui.btn('info',A.x+A.w-66,A.y,66,34,'정보',{st:'dark',s:14,r:10,d:4,fn:()=>{UI.sheet=UI.sheet?null:'pit'}});
  if(G.over){if(!p)drawOver(L);return}
  if(p&&(p.k==='pick'||p.k==='cut'||p.k==='pitch'))return;if(p&&p.k==='def'){if(!p.first||p.t>2)ui.btn('skip',A.x+A.w/2-60,A.y,120,34,'건너뛰기',{st:'dark',s:14,d:4,fn:()=>{p.hold=0;p.cl=null;p.t=p.end-.001}});return}
  const side=[],hint=t=>{if(!t)return;const w=L.hint.w,o={s:12.4,dark:1,al:.5},h=ui.richH(t,w-22,o)+9,y=L.land?L.pan.y+(L.pan.h-46-150)-h+6:L.hint.y-h;L.land?0:0;const Y=L.land?Math.max(L.infoB||0,y-24)+4:y;ui.panel(L.hint.x,Y,w,h,'glass',{r:10,flat:1});ui.rich(t,L.hint.x+11,Y+4.5,w-22,o)};
  const wait=G.mode==='online'&&((G.phase==='pitch'&&!human(pt()))||((G.phase==='bat'||G.phase==='zan')&&!human(bt())));
  if(wait){if(!L.land)info();const t=G.phase==='pitch'?(G.mis.pick?'상대 투수가 공을 고르는 중…':'상대 투수가 미션을 고르는 중…'):'상대 타자가 카드를 고르는 중…';hint((!NET.peer?'<b class="red">상대 연결이 끊겼어요.</b> 다시 들어오면 이어져요.<br>':'')+t);for(let i=0;i<3;i++)gx.rect(L.hint.x+L.hint.w/2-20+i*15,A.y+12-Math.max(0,Math.sin(gx.t*4-i*.7))*8,9,9,{r:4.5,c:PAL.gold});ui.inval();return}
  if(G.phase==='pitch'&&human(pt())){const d=G.draft,M=G.mis,sg=curStg(),cost=d.pk?pitchCost(d.pk,d.sp):0;if(!M.pick){drawMission(L);if(!L.land)info();return}
    const pkTip=canPick()?' · 카드를 위로 던지면 견제':'';hint(`${sg?`<b class="${sg>1?'red':'gold'}">${STG[sg]}</b> · `:''}${!d.pk?'구종 카드를 고르세요'+pkTip:`${tunnel(d).t}<br>화면을 밀어 위치 조정 · <b class="gold">탭하면 투구</b>${pkTip}`}${cost>1?' · <b class="red">체력 −2</b>':''}`);
    if(canVisit())ui.btn('visit',A.x,A.y,104,34,'타임아웃',{st:'white',s:14,r:10,d:4,fn:()=>gAct('visit')});if(d.pk&&d.r!=null)ui.btn('fire',L.land?A.x+114:A.x+A.w/2-62,A.y-1,124,35,'투구!',{st:'red',s:17,f:'d',k:.14,r:11,d:4,mute:1,fn:gFire});
    if(G.mo[pt()]>=MO_NEED)for(const k of spOpts(pt()))side.push([SP[k].n,d.sp===k,()=>gAct('psp',k),1,SP[k].own?'red':'gold'])}
  else if(G.phase==='bat'&&human(bt())){const s=G.sel;hint(batNotes()+(s.ci==null?'카드를 고르세요 · 위로 던지면 기다리기':'화면을 밀어 위치 조정 · <b class="gold">탭하면 스윙</b>'));if(s.ci!=null){ui.btn('take',A.x,A.y,104,34,'기다리기',{st:'white',s:14,r:10,d:4,fn:()=>act({t:'take',ci:s.ci})});ui.btn('fire',L.land?A.x+114:A.x+A.w/2-62,A.y-1,124,35,'스윙!',{st:'red',s:17,f:'d',k:.14,r:11,d:4,mute:1,fn:gFire})}
    for(const k of bspOpts())side.push([PLAYERS[k].sp,false,()=>act({t:'bsp',v:k}),1,'gold',k!==batKey()?PLAYERS[k].n:null]);for(const k of trTogOpts())side.push([TR_TOG[pX(k)].lab||PLAYERS[k].tr,trOn(k),()=>act({t:'trt',v:k}),0]);if(canSteal())side.push(['도루',!!stlOf(bt()).on,()=>act({t:'steal',keep:PREF.stealKeep?1:0}),0])}
  else if(G.phase==='zan'){hint(`<b class="gold">실제 공이 보입니다.</b> [잔상]을 쓰면 반대 타석으로 바꿔 파란 칸처럼 뒤집힌 스윙으로 칩니다 (기세 ${MO_NEED})`);if(human(bt())){ui.btn('zan0',A.x,A.y,150,34,'그대로 치기',{st:'white',s:15,d:4,fn:()=>act({t:'zan',v:0})});ui.btn('zan1',A.x+160,A.y,110,34,'잔상!',{st:'gold',s:16,d:4,fn:()=>act({t:'zan',v:1})})}}
  else if(R){drawResult(L,R);const lab=!R.end?'다음 투구':finNow()?'경기 종료':G.outs>=3?'공수 교대':'다음 타자',w=L.land?(R.def?130:178):R.def?150:178,x=L.land?A.x+(R.def?104:0):A.x+A.w/2-w/2+(R.def?6:0);if(R.def)ui.btn('replay',A.x,A.y,92,34,'다시 보기',{st:'white',s:13.5,r:10,d:4,fn:()=>playField(R.def,false)});ui.btn('next',x,A.y-2,w,36,lab,{st:'gold',s:17,r:11,d:4,fn:()=>gAct('next')})}
  if(!L.land)info();
  // 옆 단추: 필살기(크게), 특성·도루(작게)
  const lf=PREF.lefty,bw=104;let y=L.land?L.st.h*.27:Math.min(L.grid.y-14,Math.max((L.infoB||150)+8,L.grid.y-side.length*44-6));if(!L.land&&side.length)y=Math.max(150,Math.min(y,L.grid.y+L.grid.s-side.length*44));
  side.forEach(([t,on,fn,big,st,sub],i)=>{const x=lf?L.st.x+7:L.st.x+L.st.w-bw-7,h=big?33:28,e=backOut((ui.age('sd'+t,.4)-i*.06)/.3);if(e<=0)return;gx.save();gx.move((1-e)*(lf?-130:130),0);if(big)gx.glow(x+bw/2,y+h/2,60,'#ffd84a',.35+.2*Math.sin(gx.t*4+i));ui.btn('sd'+i,x,y,bw,h,t,{st:big?st:on?'green':'dark',on:big&&on,s:13.5,r:9,d:4,sub:sub||(big?null:on?'켜짐':'꺼짐'),fn});gx.restore();y+=h+12})}
function batNotes(){
  const pd=G.pend,ps=G.prev&&G.prev.s,cs=shownOf(pd),same=ps&&ps.r===cs.r&&ps.c===cs.c,bx=pX(batKey()),Q=G.prev&&PITCHES[G.prev.pk],A=G.bsa||{},on=[];for(const x of BSP_ON)if(A[x]&&!(x==='clark'&&A.clarkUsed)){const k=RUN_SP[x]?G.bases.find(b=>pX(b)===x):batKey(),P=PLAYERS[k];if(P)on.push(P.sp+(x==='dom'?` ${A.domN||0}/${DOM_WIN}`:''))}
  const L=[pd.stg?`<b class="${pd.stg>1?'red':'gold'}">투수 ${STG[pd.stg]}</b>`:'',pd.hide&&pd.hide.length?`${kwFmt('[간파]')} ${pd.hide.map(k=>PITCHES[k].n).join('·')} 아님`:'',pd.zk?`<b class="blue">[정확한 눈]</b> 이번 공은 ${pd.zk==='S'?'스트라이크':'볼'}`:'',
    G.bsa.metro?`<b class="blue">[완벽한 박자]</b> 구속 변화 ${kwFmt('[강화]')}`:same?`<b class="blue">같은 위치</b> 같은 구속 ${kwFmt('[강화]')}${cX(batKey())==='laser'?'':`, 2단계 차이 ${kwFmt('[약화]')}`}`:'',
    !G.bsa.metro&&Q&&bx==='val'?`<b class="blue">[육감]</b> 직전 공(${Q.n})과 같은 구속 ${kwFmt('[강화]')}`:'',!G.bsa.metro&&Q&&bx==='metro'?`<b class="blue">[템포]</b> 직전 공(${Q.n})과 같은 구종 ${kwFmt('[강화]')}`:'',
    G.linkOn&&!G.swung?`<b class="blue">[연결]</b> 첫 스윙 ${kwFmt('[강화]')}`:'',G.rev&&G.rev.length?`<b class="blue">투수 손패 공개</b> ${G.rev.map(e=>PITCHES[e.k].n).join('·')}`:'',ptX()==='spin'&&G.strikes===2?`<b class="red">투수 [회전력]</b> 움직임 2칸 구종은 빗맞으면 헛스윙`:'',
    Object.keys(G.psa||{}).filter(k=>k!==pd.sp).map(k=>`<b class="red">투수 [${SP[k].n}]</b>`).join(' · '),pd.eye?'<b class="gold">동체 시력</b>':'',pd.zero?`<b class="gold">퍼스트 스트라이크</b> ${inZ(pd.r,pd.c)?'존 안 · 도착 칸 공개':'아무것도 안 보임 → 볼'}`:'',pd.dstl?'<b class="gold">딜레이드 스틸</b>':'',on.length?`<b class="gold">${on.join(' · ')}</b>`:''].filter(Boolean);return L.length?L.join(' · ')+'<br>':''}
function drawMission(L){const M=G.mis,w=Math.min(340,L.st.w-24),x=L.st.x+(L.st.w-w)/2,rows=M.offer.map(k=>[k,ui.richH(`${MISSIONS[k].d}<br><b class="blue">→ ${kwFmt(MISSIONS[k].rw)}</b>`,w-48,{s:12.6})+42]),h=rows.reduce((a,r)=>a+r[1]+10,0)+42,y=Math.max(L.land?64:L.grid.y-24,Math.min(L.grid.y+(L.grid.s-h)/2,APP.VH-h-66)),e=backOut(ui.age('mis'+(G.li[bt()]+G.inning*50),.4)/.3);
  gx.rect(L.st.x,0,L.st.w,APP.VH,{c:'#050c1c',a:.45*Math.min(1,e)});gx.at(x+w/2,y+h/2,{s:.85+.15*e},()=>{gx.move(-x-w/2,-y-h/2);ui.panel(x,y,w,h,'paper',{r:18,d:5});ui.ribbon('투수 미션',x+w/2,y-15,34,{al:.5});gx.text('하나를 고르세요 · 타자에게도 공개돼요',x+w/2,y+31,{s:12.5,f:'h',w:700,al:.5,c:PAL.mut});let Y=y+44;
    for(const[k,rh]of rows){const X=MISSIONS[k],id='mis:'+k,dn=ui.isDown(id)?3:0;gx.rect(x+12,Y-2,w-24,rh+5,{r:13,c:PAL.navy});gx.rect(x+14,Y+3,w-28,rh-3,{r:11,c:'#06357c'});gx.rect(x+14,Y+dn,w-28,rh-4,{r:11,c:'#ffffff',c2:'#dbe8fb'});gx.text(X.n,x+26,Y+17+dn,{s:16.5,f:'h',w:700});ui.rich(`${X.d}<br><b class="blue">→ ${kwFmt(X.rw)}</b>`,x+26,Y+29+dn,w-48,{s:12.6});ui.hit(id,x+14,Y,w-28,rh,{fn:()=>act({t:'mis',v:k})});Y+=rh+10}})}
function drawResult(L,R){
  const P=PITCHES[R.pk],t=R.pick?R.end:R.end||{S:'스트라이크',B:'볼',F:'파울'}[R.call],hit=/안타|루타|홈런/.test(t)&&!/병살/.test(t),good=hit||/볼넷|몸에|볼$/.test(t),e=backOut(ui.age('res'+G.pseq+(R.end||R.call),.6)/.32),cx=L.st.x+L.st.w/2,def=L.def,y=def?APP.VH*(L.land?.76:.74):L.grid.y-(L.land?20:34);
  const col=/홈런/.test(t)?['#fff3a0','#ff9a00','#7a2c00']:hit?['#ffffff','#ffe169','#7a4a00']:/아웃|삼진|병살|실패|견제사/.test(t)?['#ffffff','#ffb3ba','#8a0014']:R.call==='B'||good?['#ffffff','#b8f5d2','#06603a']:['#ffffff','#cfe4ff','#0a2f6e'];
  const sub=R.pick?`${R.b}루 주자 아웃`:`${P.n} · ${SPD[P.t]}${R.runs?` · <b class="gold">${R.runs}점 득점</b>`:''}${R.mo?`<br>${R.mo.map(kwFmt).join('<br>')}`:''}`,w=Math.min(330,L.st.w-20),sh=ui.richH(sub,w-24,{s:12.4,dark:1}),big=Math.min(50,L.st.w*.13);
  if(/홈런/.test(t)){gx.glow(cx,y,190,'#ffd84a',.5);if(Math.random()<.12)burst(L.st.x+Math.random()*L.st.w,L.grid.y-60-Math.random()*120,FANC,18,200)}
  gx.save();gx.fade(Math.min(1,e*1.4));const bw=Math.max(150,Math.min(w,Math.max(gx.tw(t,{s:big,f:'d',w:700})+40,...sub.split('<br>').map(q=>gx.tw(q.replace(/<[^>]+>/g,''),{s:12.4})+34))));gx.rect(cx-bw/2,y+big*.35,bw,sh+23,{r:12,c:'#0a1428',a:.82});ui.rich(sub,cx-w/2+12,y+big*.35+18,w-24,{s:12.4,dark:1,al:.5});gx.restore();
  gx.at(cx,y,{s:.4+.6*e,r:-.045*e},()=>gx.text(t,0,0,{s:big,f:'d',w:700,al:.5,c:col[0],c2:col[1],st:col[2],sw:6,sh:[4,'#0a1428'],k:.14,max:L.st.w-26}))}
function drawOver(L){const[a,b]=G.score,w=G.win!=null?G.win:a===b?-1:a>b?0:1,me=G.me,win=w===me,t=w<0?'무승부':win?'승리!':w===1-me?'패배':TEAM[w]+' 승리',e=backOut(ui.age('over',.6)/.4),cx=L.st.x+L.st.w/2,y=APP.VH*.4,W=Math.min(330,L.st.w-24);gx.rect(L.st.x,0,L.st.w,APP.VH,{c:'#050c1c',a:.6*Math.min(1,e)});if(win){gx.glow(cx,y-40,230,'#ffd84a',.45);if(Math.random()<.02)confetti()}
  gx.at(cx,y,{s:.7+.3*e},()=>{ui.panel(-W/2,-30,W,176,'paper',{r:20,d:6});gx.text(t,0,-46,{s:64,f:'d',w:700,al:.5,c:'#fff',c2:win?'#ffe169':'#cfe0fb',st:win?'#86000f':'#0a2f6e',sw:7,sh:[5,'#0a1428'],k:.14});for(const q of[0,1]){const X=(q?1:-1)*W*.27;gx.rect(X-36,8,72,24,{r:7,c:lighten(TCOL[q][0],.12),c2:TCOL[q][0]});gx.text(TEAM[q]+(q===me?' (나)':''),X,20.5,{s:13,f:'h',w:700,al:.5,c:'#fff'});gx.text(G.score[q],X,66,{s:56,f:'d',w:700,al:.5})}gx.text(':',0,62,{s:40,f:'d',w:700,al:.5,c:'#93a3bd'});
    if(G.win!=null)gx.text('투수가 쓰러졌습니다',0,100,{s:12.5,al:.5,c:PAL.mut});ui.btn('overinfo',-W/2+16,106,96,28,'타석 기록',{s:13.5,d:3,fn:()=>{UI.sheet='log'}});ui.btn('new',-W/2+122,104,W-138,32,'메인으로',{st:'gold',s:16,d:4,fn:()=>gAct('new')})})}

// ── 화면 위로 지나가는 연출: 필살기 띠, 공수 교대, 아웃 도장, 득점
function drawFx(L){
  const cx=L.st.x+L.st.w/2,W=L.st.w,VH=APP.VH;for(const q of GV.fx){const a=1-q.l/q.T,r=q.r*(q.sq?1:.4+.6*a);if(q.sq)gx.at(q.x,q.y,{r:q.l*5+q.x,sy:Math.cos(q.l*7+q.x),a:Math.min(1,a*3)},()=>gx.rect(-r,-r*.6,r*2,r*1.2,{r:1,c:q.c}));else{gx.rect(q.x-r,q.y-r,r*2,r*2,{r,c:q.c,a});gx.glow(q.x,q.y,r*2.6,q.c,a*.4)}}
  const B=GV.band;if(B){const t=now()-B.at,i=ease(t/.22),o=clamp((t-.93)/.22),x=-(1-i)*W*1.3+o*W*1.4,c=TCOL[B.t],y=VH*.38,h=112;gx.rect(L.st.x,0,W,VH,{c:'#050c1c',a:.62*Math.min(i,1-o)});gx.save();gx.clip(L.st.x,0,W,VH);gx.move(cx+x,y);gx.save();gx.rot(-.09);gx.rect(-W,-6,W*2,h+12,{c:'#fff'});gx.rect(-W,0,W*2,h,{c:lighten(c[0],.12),c2:c[1]});for(let j=0;j<16;j++){const lx=((j*137+t*1500)%(W*2))-W;gx.rect(lx,8+j*6.4,90+j*7,2.4,{r:1,c:'#fff',a:.28})}gx.text(TEAM[B.t]+' 필살기',0,20,{s:15,f:'h',w:700,al:.5,c:'#ffe169'});const s=1+.1*Math.sin(Math.min(1,t*3)*Math.PI);gx.at(0,56,{s},()=>gx.text(B.name,0,0,{s:44,f:'d',w:700,al:.5,c:'#fff',c2:'#ffe9a8',st:'#0a1428',sw:5,sh:[3.5,'#0a1428'],k:.16,max:W-30}));gx.text(B.desc,0,95,{s:12,f:'h',w:500,al:.5,c:'#fff',max:W-26});gx.restore();gx.restore()}
  const I=GV.inn;if(I){const t=now()-I.at;if(t>1.75)GV.inn=null;else{const i=ease(t/.25),o=clamp((t-1.5)/.25),k=Math.min(i,1-o),c=TCOL[I.t],y=VH*.36;gx.rect(L.st.x,0,W,VH,{c:'#050c1c',a:.7*k});gx.save();gx.clip(L.st.x,0,W,VH);gx.move(cx+(1-i)*W-o*W,y);gx.save();gx.skew(.14);gx.rect(-W,-8,W*2,132,{c:PAL.gold});gx.rect(-W,-2,W*2,120,{c:lighten(c[0],.1),c2:c[1]});gx.restore();if(I.kind==='end'){gx.text(`${TEAM[0]} ${I.sc[0]} : ${I.sc[1]} ${TEAM[1]}`,0,20,{s:17,f:'h',w:700,al:.5,c:'#ffe169'});gx.text('경기 종료',0,58,{s:50,f:'d',w:700,al:.5,c:'#fff',st:'#0a1428',sw:5,k:.14});gx.text(I.w<0?'무승부':TEAM[I.w]+' 승리',0,98,{s:18,f:'h',w:700,al:.5,c:'#fff'})}else{for(let j=0;j<3;j++){const e=backOut((t-.12-j*.09)/.2);gx.glow((j-1)*26,18,18*e,'#ff4d5e',.7);gx.rect((j-1)*26-8*e,18-8*e,16*e,16*e,{r:8,c:'#ff8d98',c2:'#ff2f49',b:'#fff',bw:2})}gx.text('공수 교대',0,58,{s:50,f:'d',w:700,al:.5,c:'#fff',st:'#0a1428',sw:5,k:.14});gx.text(I.nx,0,98,{s:16.5,f:'h',w:700,al:.5,c:'#ffe169'})}gx.restore()}}
  const S=GV.stamp;if(S){const t=now()-S.at;if(t>1.35)GV.stamp=null;else{const o=clamp((t-1.1)/.25),y=S.mini?VH*.2:VH*(L.land?.4:.3);if(S.mini){gx.save();gx.fade(1-o);ui.panel(cx-95,y,190,44,'glass',{r:12});gx.text(S.big,cx,y+15,{s:20,f:'d',w:700,al:.5,c:'#ff8d86'});gx.text(S.sub||'',cx,y+33,{s:11.5,al:.5,c:'#fff',max:176});gx.restore()}else{const k=t<.14?3-2*(t/.14):1+.05*Math.sin((t-.14)*20)*Math.exp(-(t-.14)*8);if(t<.1)gx.rect(L.st.x,0,W,VH,{c:'#fff',a:.35*(1-t/.1)});if(t<.5){const r=30+t*460;gx.rect(cx-r,y-r,r*2,r*2,{r,c:'#ffffff00',b:'#ff5b6e',bw:9*(1-t*2)+.5,a:1-t*2})}gx.at(cx,y,{s:k,r:-.09,a:Math.min(1,t*12)*(1-o)},()=>{gx.text(S.big,0,0,{s:S.big.length>4?56:78,f:'d',w:700,al:.5,c:'#fff',c2:'#ffc4c9',st:'#c1001b',sw:8,sh:[5,'#4d000b'],k:.14,max:W-30})});if(S.sub){const w=Math.min(W-30,gx.tw(S.sub,{s:14,f:'h',w:700})+30);gx.save();gx.fade(clamp(t*6-.6)*(1-o));gx.rect(cx-w/2,y+46,w,28,{r:9,c:'#0a1428',a:.88});gx.text(S.sub,cx,y+60.5,{s:14,f:'h',w:700,al:.5,c:'#fff',max:w-16});gx.restore()}}}}
  const Q=GV.pop;if(Q){const t=now()-Q.at,D=Q.hr?1.5:.5;if(t>D+1.1)GV.pop=null;else{const k=backOut(t/.25)*(1-clamp((t-D-.85)/.25)),y=VH*(L.land?.3:.2),w=246;gx.at(cx,y,{s:.6+.4*k,a:Math.min(1,k)},()=>{gx.glow(0,0,170,'#ffd84a',.45);ui.panel(-w/2,-38,w,76,'navy',{r:16,d:5});for(const q of[0,1]){const X=q?76:-76,sx=q?30:-30;gx.rect(X-26,-13,52,26,{r:8,c:lighten(TCOL[q][0],.15),c2:TCOL[q][0]});gx.text(TEAM[q],X,.5,{s:14,f:'h',w:700,al:.5,c:'#fff'});const ts={s:42,f:'d',w:700,al:.5,c:q===Q.t?'#ffe169':'#fff'};if(q!==Q.t)gx.text(Q.to[q],sx,1,ts);else{gx.save();gx.clip(sx-20,-28,40,56);const f=ease(t/D);if(Q.hr&&f<1){const v=f*14,i=Math.floor(v);gx.text((i*7+3)%10,sx,1+(v-i)*50,ts);gx.text((i*7+10)%10,sx,1+(v-i-1)*50,ts)}else{const e=Q.hr?1:f;gx.text(Q.from[q],sx,1-e*50,ts);gx.text(Q.to[q],sx,1+(1-e)*50,ts)}gx.restore()}}gx.text(':',0,-1,{s:32,f:'d',w:700,al:.5,c:'#8fa9da'})})}}
  const T=GV.tip;if(T){GV.tip=null;const s=15,w=Math.min(W-20,gx.tw(T.t,{s,f:'h',w:700})+34),y=L.land?APP.VH*.24:L.grid.y+L.grid.s*.4;gx.rect(cx-w/2-2,y-21,w+4,44,{r:14,c:PAL.navy,a:T.go?1:.6});gx.rect(cx-w/2,y-19,w,38,{r:12,c:T.go?'#ff5b6e':'#1a2c4f',c2:T.go?'#d8001f':'#0e1a33',a:T.go?1:.75});gx.text(T.t,cx,y+.5,{s,f:'h',w:700,al:.5,c:'#fff',max:w-16})}}

// ── 정보 창
const INFO={pit:'투수 구종',deck:'타자 덱',log:'타석 기록',lu:'라인업'};
const evRes=e=>{const pts=e.runs?` <b class="gold">(${e.runs}점)</b>`:'';if(e.a==='take'){const t=e.call==='S'?'루킹 스트라이크':e.call==='H'?'몸에 맞는 공':'볼';return(e.end&&e.end!==t?`${t} → <b>${e.end}</b>`:t)+pts}
  // 맞힌 칸: 정타(진한 칸)·빗맞음(연한 칸). 아무 칸에도 안 맞았으면 결과(헛스윙 등)만
  const hit=(e.bunt?'기습 번트':e.cv==='D'?'정타':e.cv==='L'?'빗맞음':'')+(e.sh&&e.cv?'(흔들림)':''),t=e.call==='X'?`<b>${e.end}</b>`:(e.call==='S'?'헛스윙':e.call==='B'?'볼':'파울')+(e.end?` → <b>${e.end}</b>`:'');return`${hit?hit+' · ':''}${t}${pts}`};
const INFO_DRAW={
  pit(f){const t=pt(),k=G.pk[t],Q=PCARDS[k],hp=hideP(),sta=seenSta(),stg=G.phase==='pitch'?curStg():G.pend?G.pend.stg:curStg(),pc=G.pc[t],dsc=hp?G.pv.disc:pc.disc,cw=74,y=f.y;drawPCard(k,f.x+3,y+3,cw);const g=ui.flow(f.x+cw+14,y,f.w-cw-14);gx.text(Q.n,g.x,g.y+12,{s:20,f:'d',w:700,k:.16});gx.text(`${TEAM[t]} · ${Q.hand==='L'?'좌투':'우투'}`,g.x+14+gx.tw(Q.n,{s:20,f:'d',w:700}),g.y+14,{s:12,f:'h',w:700,c:PAL.mut});g.y+=27;g.p(`<b class="blue">[${Q.tr}]</b> ${kwFmt(Q.td)}`,{s:12});g.p(`<b class="red">필살기 [${Q.sp}]</b> ${kwFmt(Q.sd)}`,{s:12});f.y=Math.max(g.y,y+cw*1.4+12);
    f.p(`체력 <b>${sta}/${STA_MAX}</b> · ${STG[stgOf(sta)]} · 이번 이닝 타임아웃 ${G.visit[t]?'남음':'사용함'}<br>투수 덱 ${pc.draw.length}장, 손패 ${hp?G.pv.hand:pc.hand.length}장`,{s:12.3,c:PAL.mut});
    f.table([['구종',1.35],['구속',.7],['움직임',1.3],['최초',.6,1],['사용',.6,1]],G.pit[t].map(k=>{const e=effMv(k,stg),b=baseMv(k),P=PITCHES[k],u=dsc.filter(x=>x===k).length,r=[`<b>${P.n}</b>${u>=G.pdeck[t][k]?' <span class="muted">소진</span>':''}`,SPD[P.t],mv(e)+(e.up!==b.up||e.arm!==b.arm?` <span class="muted">(원래 ${mv(b)})</span>`:''),String(G.pdeck[t][k]),String(u)];r.gone=u>=G.pdeck[t][k];return r}));f.muted('소진된 구종은 다시 섞일 때까지 던질 수 없어서 후보 칸에서도 빠져요.')},
  deck(f){const b=G.bs,x=b.disc.reduce((m,k)=>(m[k]=(m[k]||0)+1,m),{}),all=G.deck[bt()];f.h(TEAM[bt()]+' 스윙 덱');f.table([['카드',1.3],['모양',.9],['최초',.7,1],['사용·버림',.9,1]],Object.keys(all).map(k=>[`<b>${CARDS[k].n}</b>`,[32,(x,y)=>drawMini(k,x,y,32)],String(all[k]),String(x[k]||0)]));f.muted(`덱 ${b.draw.length}장 · 손패 ${b.hand.length}장. 남은 카드 구성은 비공개.${b.draw.length?'':' 덱이 바닥나서 이제부터는 안간힘(진한 칸 1개) 카드만 받아요.'}`)},
  log(f){const R=G.res;if(R&&G.phase==='result'&&!GV.play&&R.steps){f.h('이번 판정');[...R.steps,...(R.def?R.def.ev:[]),...(R.mo||[])].forEach((s,i)=>{gx.rect(f.x,f.y+1,17,17,{r:8.5,c:PAL.blue});gx.text(i+1,f.x+8.5,f.y+9.8,{s:10.5,f:'h',w:700,al:.5,c:'#fff'});f.p(kwFmt(s),{in:24,s:12.6,g:5})})}
    const one=(ab,cur)=>{const P=PLAYERS[ab.bk],l=ab.ev[ab.ev.length-1],pts=ab.ev.reduce((a,e)=>a+(e.runs||0),0),end=!l?'':l.pick?(l.out?'견제사':''):l.end?`${l.end}${pts?` (${pts}점)`:''}`:'';f.gap(4);gx.rect(f.x,f.y,f.w,25,{r:7,c:cur?'#ffe9a0':'#dbe5f3'});gx.text(`${ab.inn}회${ab.half?'말':'초'} ${TEAM[ab.half]} · ${ab.no}번 ${P?P.n:''}`,f.x+9,f.y+13,{s:13,f:'h',w:700,max:f.w*.6});if(end)gx.text(end,f.x+f.w-9,f.y+13,{s:13,f:'h',w:700,al:1,c:/안타|루타|홈런/.test(end)?PAL.red:PAL.blue,max:f.w*.38});f.y+=28;let n=0;if(!ab.ev.length)return f.muted('아직 없어요.');f.table([['',.5],['',1],['',1.1],['',2.4]],ab.ev.map(e=>e.pick?['견제',BN[e.b],'',e.out?`<b class="red">견제사</b> (${BN[e.b]} 주자 아웃)`:'리드 없음']:[++n+'구',PITCHES[e.pk].n,`${height(e.r)} ${inZ(e.r,e.c)?'존':'볼'}`,evRes(e)+(e.sp.length?` <span class="gold">[${e.sp.join('] [')}]</span>`:'')]),{s:12})};
    f.h('타석 기록');const H=G.hist||[],hide=GV.play;if(G.cur)one(hide?{...G.cur,ev:G.cur.ev.slice(0,-1)}:G.cur,1);H.slice().reverse().forEach(a=>one(a));if(!G.cur&&!H.length)f.muted('아직 없어요.')},
  lu(f){for(const t of[bt(),pt()]){f.h(`${TEAM[t]} ${t===bt()?'(공격)':'(수비)'}`);const cur=t===bt()?G.li[t]%9:-1;for(let j=0;j<9;j++){const i=(G.li[t]+j)%9,k=G.lu[t][i],P=PLAYERS[k],y=f.y,cw=46;if(!P){f.muted(`${i+1}번 비어 있음`);continue}const mk=`<b class="blue">[${P.tr}]</b> ${kwFmt(P.td)}<br><b class="red">필살기 [${P.sp}]</b> ${kwFmt(P.sd)}`,h=Math.max(cw*1.4+12,ui.richH(mk,f.w-cw-26,{s:11.6})+34);gx.rect(f.x,y,f.w,h,{r:11,c:i===cur?'#fff2bd':'#fff',b:i===cur?'#f0a400':'#c4d1e5',bw:1.5});drawPCard(k,f.x+7,y+6,cw,{sh:0});const x=f.x+cw+17;gx.text(`${i+1}`,x,y+15,{s:15,f:'d',w:700,c:PAL.blue});gx.text(P.n,x+16,y+15,{s:15.5,f:'d',w:700,k:.14});gx.text(`${G.lpos[t][i]} · ${P.bat}타${i===cur?' · 타석':''}`,f.x+f.w-9,y+15,{s:11.5,f:'h',w:700,al:1,c:i===cur?'#b36b00':PAL.mut});ui.rich(mk,x,y+27,f.w-cw-26,{s:11.6});f.y+=h+7}}}};
function infoPanel(id,x,y,w,h,cur,set,close){const ks=Object.keys(INFO);ui.panel(x,y,w,h,'paper',{r:16,d:4});const cw=(w-20-(close?34:0))/4;ks.forEach((k,i)=>{const on=cur===k;ui.btn(id+k,x+9+i*(cw+1),y+10,cw-4,28,INFO[k],{st:on?'gold':'white',s:12.5,r:8,d:3,fn:()=>set(k)})});if(close)xBtn(id+'x',x+w-20,y+22,close);ui.scroll(id+'s'+cur,x+6,y+48,w-12,h-56,W=>{const f=ui.flow(7,4,W-14);INFO_DRAW[cur](f);return f.y+10})}
function drawSheet(L){
  if(L.land){infoPanel('il',L.info.x,L.info.y,L.info.w,L.info.h,UI.sheet||(UI.sheet='lu'),k=>{UI.sheet=k});return}
  if(APP.side){const w=APP.side,h=APP.VH-24;UI.sl=UI.sl||'lu';UI.sr=UI.sr||'log';infoPanel('il',-w-14,10,w,h,UI.sl,k=>{UI.sl=k});infoPanel('ir',APP.VW+14,10,w,h,UI.sr,k=>{UI.sr=k});}
  const v=ui.a('sheet',UI.sheet?1:0,15);if(v<.01)return;if(UI.sheet)UI.last=UI.sheet;const h=APP.VH*.74,y=APP.VH-h*v;gx.rect(0,0,APP.VW,APP.VH,{c:'#050c1c',a:.6*v});ui.hit('sh#',0,0,APP.VW,APP.VH,{block:1,mute:1,fn:()=>{UI.sheet=null}});ui.hit('sh##',0,y,APP.VW,h,{});infoPanel('is',4,y,APP.VW-8,h+20,UI.last,k=>{UI.sheet=k},()=>{UI.sheet=null})}
function drawLegend(L){const I=[['#ffffff','zone','스트라이크 존 (가운데 3×3)'],['#ffffff','ring','타자에게 보이는 위치'],['#ffffff','dash','구종별 예상 도착 위치'],['#5db4ff','dash','이전 공이 보인 위치 (겹치면 파란 고리)'],['','ball','목표 · 실제 도착'],['','card','스윙 카드의 진한 칸 / 연한 칸'],['#46e08f','dash','이 공이면 타자 [강화] (같은 칸 · 같은 구속 등)'],['#ff6b5e','dash','이 공이면 타자 [약화] (같은 칸 · 구속 2단계 차이 등)'],['','hatch','몸쪽 끝 줄: 기다리면 몸에 맞는 공 (출루)']];
  modal('leg','기호 설명',f=>I.forEach(([c,k,t])=>{const x=f.x+16,y=f.y+17;gx.rect(x-16,y-16,32,32,{r:8,c:'#5d4a36'});if(k==='zone')gx.rect(x-11,y-11,22,22,{r:4,c:'#ffffff66',b:'#fff',bw:1.3});else if(k==='ring')gx.rect(x-11,y-11,22,22,{r:11,c:'#0a142899',b:'#fff',bw:3});else if(k==='dash')gx.img(dashRing(c,'rgba(10,20,40,.62)'),x-13,y-13,26,26);else if(k==='ball')drawBall(x,y,9);else if(k==='hatch')gx.img(hatch(),x-12,y-12,24,24);else{gx.rect(x-13,y-10,13,20,{r:4,c:'#ffe15a',c2:'#f7a000'});gx.rect(x+1,y-10,12,20,{r:4,c:'#fff0b0',a:.7})}const h=ui.richH(kwFmt(t),f.w-46,{s:13.3});ui.rich(kwFmt(t),f.x+42,y-h/2,f.w-46,{s:13.3});f.y+=39}),{close:()=>{UI.leg=false},btns:[['닫기','white',()=>{UI.leg=false}]]})}

function drawGame(){
  const L=APP.L=gameLayout();gvStep(gx.dt);if(!G)return;
  if(L.land)gx.rect(0,0,APP.VW,APP.VH,{c:'#14264d',c2:'#081226'});
  // 밀기(위치 조정)·탭(스윙/투구). 다른 단추보다 아래에 깔림
  const pan={start(){const[r,c]=gCur();L0={r,c}},move(P){if(!gCan())return;const u=L.grid.s/N;gMove(L0.r+Math.round(P.dy/u),L0.c+Math.round(P.dx/u))}};if(gCan())ui.hit('stage',0,0,APP.VW,APP.VH,{mute:1,fn:gFire,drag:pan});
  drawStage(L);if(!L.def&&!G.over){drawGrid(L);
    // 스윙하는 동안에는 배트가 투구판 위로 지나감
    const p=GV.play;if(p&&p.k==='pitch'){const z=L.st.w/400;gx.save();gx.clip(L.st.x,0,L.st.w,APP.VH);gx.move(L.st.x,L.fy-200*z);gx.zoom(z);drawBatter(p);gx.restore();drawFlight(L,p,shownOf(G.pend),L.grid.s/N)}}
  drawHud(L);if(!L.def&&!G.over&&!GV.play)ui.btn('leg',L.st.x+L.st.w-46*L.k-6,L.land?88:108,34,30,'?',{st:'dark',s:18,r:10,d:3,fn:()=>{UI.leg=true}});
  drawHand(L);drawControls(L);drawFx(L);drawSheet(L);if(UI.leg)drawLegend(L);
  if(UI.quit)modal('quit','경기 나가기',f=>{f.p('<b>정말로 퇴장하시겠습니까?</b>',{s:17,al:.5});f.p('진행 중인 경기는 저장되지 않아요.',{al:.5,c:PAL.mut})},{close:()=>{UI.quit=false},c1:'#ff5b6e',c2:'#d8001f',dk:'#86000f',btns:[['계속하기','white',()=>{UI.quit=false}],['퇴장','red',()=>gAct('new')]]});
  ui.keys=gKeys}
let L0={r:3,c:3};

// ── 조작
const gPitch=()=>G&&G.phase==='pitch'&&human(pt())&&G.mis&&G.mis.pick&&G.draft.pk&&G.draft.sr!=null;
const gCan=()=>!GV.play&&!UI.sheet0&&(gPitch()||G&&G.phase==='bat'&&human(bt())&&G.sel.ci!=null&&G.sel.r!=null);
const gCur=()=>G.phase==='pitch'?[G.draft.sr,G.draft.sc]:[G.sel.r,G.sel.c];
function gFire(){if(!gCan())return;if(G.phase==='pitch'){const d=G.draft;if(d.pk&&d.r!=null)act({t:'pitch',pk:d.pk,r:d.r,c:d.c,sp:d.sp||null})}else act({t:'swing',ci:G.sel.ci,r:G.sel.r,c:G.sel.c})}
function gMove(r,c){r=Math.max(0,Math.min(N-1,r));c=Math.max(0,Math.min(N-1,c));
  if(G.phase==='pitch'){const d=G.draft;if(!validS(r,c,d.e)){if(validS(r,d.sc,d.e))c=d.sc;else if(validS(d.sr,c,d.e))r=d.sr;else return}if(r!==d.sr||c!==d.sc){const a=arrOf(r,c,d.e);d.sr=r;d.sc=c;d.r=a.r;d.c=a.c;ui.inval()}return}
  // 한 축만이라도 맞춰서 벽에 붙듯 멈추기
  const k=G.bs.hand[G.sel.ci];if(!swOk(k,r,c)){if(swOk(k,r,G.sel.c))c=G.sel.c;else if(swOk(k,G.sel.r,c))r=G.sel.r;else return}G.sel.r=r;G.sel.c=c;ui.inval()}
function gKeys(e){if(UI.quit||UI.leg||GV.play)return;const d={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];if(e.key==='Enter'){e.preventDefault();if(gCan())return gFire();if(G.phase==='result'&&!G.over)return gAct('next');return}
  if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();if(G.phase==='pitch'&&human(pt())&&G.draft.pi!=null&&canPick())return act({t:'pick',i:G.draft.pi});if(G.phase==='bat'&&human(bt())&&G.sel.ci!=null)return act({t:'take',ci:G.sel.ci})}
  if(d&&gCan()){e.preventDefault();const[r,c]=gCur();gMove(r+d[0],c+d[1])}
  const n=+e.key;if(n>=1&&n<=9){if(G.phase==='pitch'&&human(pt())&&G.mis.pick&&G.pc[pt()].hand[n-1])gAct('pk',n-1);else if(G.phase==='bat'&&human(bt())&&G.bs.hand[n-1])gAct('card',n-1)}}
function gAct(a,v){
  ui.inval();const re=()=>{const d=G.draft;if(!d.pk)return;d.e=effFor(d.pk,curStg(),d.sp);if(d.sr!=null){if(validS(d.sr,d.sc,d.e)){const q=arrOf(d.sr,d.sc,d.e);d.r=q.r;d.c=q.c}else d.r=d.c=d.sr=d.sc=null}};
  if(a==='new'){APP.wipe(()=>{if(G&&G.mode==='online')netLeave();G=null;gvReset();SET.step='home';SET.modal=null;render()});return}
  if(a==='pk'){const d=G.draft;d.pi=v;d.pk=G.pc[pt()].hand[v];d.e=effFor(d.pk,curStg(),d.sp);if(d.sr==null||!validS(d.sr,d.sc,d.e)){d.sr=3;d.sc=3;if(!validS(3,3,d.e)){d.sr=3-d.e.up;d.sc=3-d.e.arm}}re()}
  else if(a==='psp'){G.draft.sp=G.draft.sp===v?null:v;re()}
  else if(a==='visit'){const sp=G.draft.sp;act({t:'visit'});G.draft={pk:null,pi:null,r:null,c:null,sr:null,sc:null,sp}}
  else if(a==='card'){G.sel.ci=v;const k=G.bs.hand[v];if(G.sel.r==null||!swOk(k,G.sel.r,G.sel.c)){G.sel.r=3;G.sel.c=3}}
  else if(a==='next'){if(G.phase!=='result'||GV.play)return;next();return netPump()}
  render()}
