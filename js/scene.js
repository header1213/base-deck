// 경기장 그림(SVG): 카메라·구장·선수·타격/수비 장면·수비 연출
// ───────── 화면 ─────────
const TCOL=[['#074CA1','#04306a'],['#EA0029','#8a0018']]; // 원정 파랑, 홈 빨강 (상의, 모자)
const CAMS={bat:{H0:61,f:136,h:1.33,d:.3},def:{H0:60,f:185,h:3.6,d:2}};
const wp=p=>{const q=(p[0]-(FS-10))/2,r=p[1]/2;return[0.866*(q+r)-4.33,2.5-0.5*(q-r)]}; // 화면 좌표는 예전 6칸 보드 크기 그대로
const lerp=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
function P3(X,Z,Y,c){const z=Math.max(.15,Z+c.d);return[200+c.f*X/z,c.H0+c.f*(c.h-Y)/z,c.f/z]}
const f1=n=>n.toFixed(1), pp=a=>f1(a[0])+','+f1(a[1]);
function poly(pts,c,attr){return`<polygon points="${pts.map(p=>pp(P3(p[0],p[1],p[2]||0,c))).join(' ')}" ${attr}/>`}

// 사람 모양 선수
// 번개처럼(플래시 필살기) 오라: 몸 둘레 노란 빛과 작은 전기 불꽃. ph가 있으면 그 값으로 깜빡임(재생 중), 없으면 CSS로 깜빡임
function aura(X,Z,c,ph=null){const[x,y,s]=P3(X,Z,0,c),k=s*.55,a0=ph==null?0:ph*4,op=ph==null?1:.7+.3*Math.abs(Math.sin(ph*7)),sw=f1(Math.max(1,k*.035));
  const zz=a=>{const cx=x+Math.cos(a)*k*.36,cy=y-k*.55+Math.sin(a)*k*.5;return`<path d="M${f1(cx)},${f1(cy-k*.1)}l${f1(k*.07)},${f1(k*.08)}l${f1(-k*.08)},${f1(k*.02)}l${f1(k*.07)},${f1(k*.1)}" fill="none" stroke="#fff6b0" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`};
  return`<g${ph==null?' class="aura"':''} opacity="${op.toFixed(2)}"><ellipse cx="${f1(x)}" cy="${f1(y-k*.5)}" rx="${f1(k*.38)}" ry="${f1(k*.64)}" fill="#ffe14d" opacity=".3"/><ellipse cx="${f1(x)}" cy="${f1(y-k*.5)}" rx="${f1(k*.38)}" ry="${f1(k*.64)}" fill="none" stroke="#ffd21a" stroke-width="${sw}" opacity=".75"/>${zz(a0+.6)}${zz(a0+2.9)}${zz(a0+4.6)}</g>`}
function fig(X,Z,c,col,lab,extra='',run=null,wind=null){
  const[x,y,s]=P3(X,Z,0,c),k=s*.55;
  if(run!=null)extra+=` transform="translate(0 ${f1(-Math.abs(Math.sin(run))*k*.14)}) rotate(${f1(Math.sin(run)*10)} ${f1(x)} ${f1(y)})"`;
  // 송구 준비(wind 0→1): 통~통 두 번 가볍게 뛰며 내딛고, 머리 위 막대가 차오름
  else if(wind!=null&&wind<1)extra+=` transform="translate(0 ${f1(-Math.abs(Math.sin(wind*Math.PI*2))*k*.1)})"`;
  return`<g${extra}><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(k*.3)}" ry="${f1(k*.08)}" fill="#000" opacity=".35"/>
  <rect x="${f1(x-k*.12)}" y="${f1(y-k*.44)}" width="${f1(k*.1)}" height="${f1(k*.44)}" rx="${f1(k*.04)}" fill="#e8ebef"/>
  <rect x="${f1(x+k*.02)}" y="${f1(y-k*.44)}" width="${f1(k*.1)}" height="${f1(k*.44)}" rx="${f1(k*.04)}" fill="#d5d9de"/>
  <rect x="${f1(x-k*.24)}" y="${f1(y-k*.78)}" width="${f1(k*.08)}" height="${f1(k*.3)}" rx="${f1(k*.04)}" fill="${col[0]}"/>
  <rect x="${f1(x+k*.16)}" y="${f1(y-k*.78)}" width="${f1(k*.08)}" height="${f1(k*.3)}" rx="${f1(k*.04)}" fill="${col[0]}"/>
  <rect x="${f1(x-k*.17)}" y="${f1(y-k*.82)}" width="${f1(k*.34)}" height="${f1(k*.42)}" rx="${f1(k*.09)}" fill="${col[0]}"/>
  <circle cx="${f1(x)}" cy="${f1(y-k*.94)}" r="${f1(k*.11)}" fill="#e3b98f"/>
  <path d="M${f1(x-k*.12)},${f1(y-k*.95)}a${f1(k*.12)},${f1(k*.12)} 0 0 1 ${f1(k*.24)},0h${f1(k*.06)}z" fill="${col[1]}"/>
  ${wind!=null?(()=>{const w=Math.max(16,k*.7),h=Math.max(4,k*.1),bx=x-w/2,by=y-k*1.22-h;return`<rect x="${f1(bx-1)}" y="${f1(by-1)}" width="${f1(w+2)}" height="${f1(h+2)}" rx="${f1(h/2+1)}" fill="#0d1626" opacity=".75"/><rect x="${f1(bx)}" y="${f1(by)}" width="${f1(w*Math.min(1,wind))}" height="${f1(h)}" rx="${f1(h/2)}" fill="${wind>=1?'#7fe39a':'#ffe680'}"/>`})():''}
  ${lab?`<text x="${f1(x)}" y="${f1(y+k*.32+7)}" text-anchor="middle" font-size="${f1(Math.max(8,k*(String(lab).length>2?.22:.28)))}" font-weight="700" fill="#fff" stroke="#0d1626" stroke-width="3" paint-order="stroke">${lab}</text>`:''}</g>`;
}

// 수비수 이름표: 수비 팀 타순에서 그 위치를 맡은 선수 이름(투수·빈칸은 위치 이름)
const fName=(k,t)=>{const i=G&&G.lpos?G.lpos[t].indexOf(k):-1,P=i>=0&&PLAYERS[G.lu[t][i]];return P?P.n:FIELD[k][0]};
// 심판: call = null(대기) | 'safe'(양팔 벌림) | 'out'(주먹 들기)
function ump(X,Z,c,call){
  const[x,y,s]=P3(X,Z,0,c),k=s*.55,bk='#1b1f27';
  const arm=(dx,ang,len)=>`<rect x="${f1(x+dx-k*.04)}" y="${f1(y-k*.8)}" width="${f1(k*.08)}" height="${f1(k*len)}" rx="${f1(k*.04)}" fill="${bk}" transform="rotate(${ang} ${f1(x+dx)} ${f1(y-k*.76)})"/>`;
  const arms=call==='safe'?arm(-k*.16,90,.42)+arm(k*.16,-90,.42):call==='out'?arm(-k*.2,10,.3)+arm(k*.16,-160,.36)+`<circle cx="${f1(x+k*.22)}" cy="${f1(y-k*1.1)}" r="${f1(k*.06)}" fill="#e3b98f"/>`:arm(-k*.2,10,.3)+arm(k*.2,-10,.3);
  return`<g><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(k*.3)}" ry="${f1(k*.08)}" fill="#000" opacity=".35"/>
  <rect x="${f1(x-k*.12)}" y="${f1(y-k*.44)}" width="${f1(k*.1)}" height="${f1(k*.44)}" fill="#8a8f99"/><rect x="${f1(x+k*.02)}" y="${f1(y-k*.44)}" width="${f1(k*.1)}" height="${f1(k*.44)}" fill="#7b808a"/>
  ${arms}<rect x="${f1(x-k*.17)}" y="${f1(y-k*.82)}" width="${f1(k*.34)}" height="${f1(k*.42)}" rx="${f1(k*.09)}" fill="${bk}"/>
  <circle cx="${f1(x)}" cy="${f1(y-k*.94)}" r="${f1(k*.11)}" fill="#e3b98f"/><path d="M${f1(x-k*.12)},${f1(y-k*.95)}a${f1(k*.12)},${f1(k*.12)} 0 0 1 ${f1(k*.24)},0h${f1(k*.06)}z" fill="${bk}"/>
  ${call?`<text x="${f1(x)}" y="${f1(y-k*1.35)}" text-anchor="middle" font-size="${f1(Math.max(11,k*.34))}" font-weight="700" fill="${call==='safe'?'#7fe39a':'#ff8a80'}" stroke="#0d1626" stroke-width="3" paint-order="stroke">${call==='safe'?'세이프':'아웃'}</text>`:''}</g>`;
}
// 경기장: 하늘, 관중석, 펜스, 육각 필드, 베이스
function stadium(c,id='g'){
  let s=`<defs><linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${THEME()==='dark'?'#0b1730':'#5aa8f0'}"/><stop offset="1" stop-color="${THEME()==='dark'?'#2d4f73':'#cfe7fb'}"/></linearGradient>
  <pattern id="${id}crowd" width="9" height="7" patternUnits="userSpaceOnUse"><rect width="9" height="7" fill="${THEME()==='dark'?'#1b2433':'#8b98ad'}"/><circle cx="2" cy="2" r="1.5" fill="#c94f4f" opacity=".7"/><circle cx="6.5" cy="4.5" r="1.5" fill="#e8d7a8" opacity=".55"/><circle cx="4" cy="6" r="1.2" fill="#5e8bd6" opacity=".6"/></pattern>
  <radialGradient id="${id}glow"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient></defs>
  <rect y="-100" width="400" height="700" fill="url(#${id}sky)"/>`;
  s+=`<rect y="${c.H0-2}" width="400" height="${600-c.H0}" fill="#1c4d2e"/>`;
  // 펜스 선 (바깥 두 변을 0.5칸 밖으로)
  const wl=[],wr=[];
  for(let r=-.5;r<=5.31;r+=.581){const X=.866*r-4.33,Z=2.5+.5*r;wl.push([X-.25,Z+.433])}
  for(let q=-.31;q<=5.5;q+=.581){const X=.866*(q+5)-4.33,Z=5-.5*q;wr.push([X+.25,Z+.433])}
  const wall=[...wl,...wr],WH=c===CAMS.bat?.55:.4;
  const top=wall.map(p=>P3(p[0],p[1],WH,c)),SH=c===CAMS.bat?40:40;
  const crowd=[[-10,top[0][1]-SH*.6],...top.map(p=>[p[0],p[1]-SH]),[410,top[top.length-1][1]-SH*.6],[410,top[top.length-1][1]+2],...top.slice().reverse(),[-10,top[0][1]+2]];
  s+=`<polygon points="${crowd.map(pp).join(' ')}" fill="url(#${id}crowd)"/><polyline points="${top.map(p=>pp([p[0],p[1]-SH])).join(' ')}" fill="none" stroke="${THEME()==='dark'?'#2a3a52':'#074CA1'}" stroke-width="3"/>`;
  // 조명탑 (관중석 뒤)
  for(const x of [30,370]){const by=top[x<200?0:top.length-1][1]-SH*.6,ty=Math.max(10,by-80);
    s+=`<rect x="${x-2}" y="${ty}" width="4" height="${by-ty}" fill="#56657a"/><rect x="${x-14}" y="${ty-8}" width="28" height="11" rx="2" fill="#fbf6dc"/><circle cx="${x}" cy="${ty-2}" r="34" fill="url(#${id}glow)" opacity=".5"/>`}
  s+=`<polygon points="${[...wall.map(p=>pp(P3(p[0],p[1],WH,c))),...wall.slice().reverse().map(p=>pp(P3(p[0],p[1],0,c)))].join(' ')}" fill="#14432a" stroke="#0e3220" stroke-width="1"/>`;
  s+=`<polyline points="${wall.map(p=>pp(P3(p[0],p[1],WH,c))).join(' ')}" fill="none" stroke="#f5c518" stroke-width="2"/>`;
  // 타자 시점에서는 카메라 바로 앞(홈 주변)을 흙으로 채움
  if(c===CAMS.bat){const y=P3(0,1.0,0,c)[1];s+=`<rect x="0" y="${f1(y)}" width="400" height="${f1(600-y)}" fill="#bb8752"/>`}
  // 육각 칸
  const cells=[];for(let q=0;q<=FS;q++)for(let r=0;r<=FS;r++)cells.push([q,r]);
  cells.sort((a,b)=>wp(b)[1]-wp(a)[1]);
  for(const p of cells){
    if(c===CAMS.bat&&p[0]===FS&&p[1]===0)continue;
    const[x,z]=wp(p),dirt=hd(p,BASES[0])<=5,stripe=(p[0]-p[1]+20)%2;
    const pts=[0,1,2,3,4,5].map(i=>[x+.2887*Math.cos(i*Math.PI/3),z-.2887*Math.sin(i*Math.PI/3)]);
    s+=poly(pts,c,`fill="${dirt?(stripe?'#c4915c':'#bb8752'):(stripe?'#3e8a4d':'#367f45')}" stroke="${dirt?'#a7744a':'#2e6e3d'}" stroke-width=".5"`);
  }
  // 파울 라인과 베이스 경로
  const H=wp(BASES[0]);
  for(const e of [[0,0],[FS,FS]]){const E=wp(e);s+=`<line x1="${f1(P3(H[0],H[1],0,c)[0])}" y1="${f1(P3(H[0],H[1],0,c)[1])}" x2="${f1(P3(E[0]+(E[0]<0?-.4:.4),E[1]+.23,0,c)[0])}" y2="${f1(P3(E[0]+(E[0]<0?-.4:.4),E[1]+.23,0,c)[1])}" stroke="#f4f7f0" stroke-width="1.6" opacity=".85"/>`}
  s+=`<polyline points="${[0,1,2,3,0].map(i=>pp(P3(...wp(BASES[i]),0,c))).join(' ')}" fill="none" stroke="#f4f7f0" stroke-opacity=".35" stroke-width="1.2"/>`;
  const M=wp(FIELD.P[2]),m=P3(M[0],M[1],0,c);s+=`<ellipse cx="${f1(m[0])}" cy="${f1(m[1])}" rx="${f1(m[2]*.32)}" ry="${f1(m[2]*.1)}" fill="#d6a573"/>`;
  BASES.forEach((b,i)=>{if(!i&&c===CAMS.bat)return;const[X,Z]=wp(b),d=.13;s+=poly(i?[[X,Z+d],[X+d,Z],[X,Z-d],[X-d,Z]]:[[X-d,Z+.06],[X+d,Z+.06],[X+d,Z-.04],[X,Z-.12],[X-d,Z-.04]],c,`fill="#fbfbf7" stroke="#9aa" stroke-width=".6"`)});
  return s;
}

// 투구·타격 장면 (타자 시점)
const NOLEAD_VIS=.09;
// V: 그릴 상태(없으면 지금 상태). 타격 직후 연출 중에는 판정 전 주자 위치를 그린다
function sceneBat(V){
  const c=CAMS.bat,bases=V?V.bases:G.bases,nolead=V?V.nolead:G.nolead;let s=stadium(c);const figs=[];
  for(const k in FIELD){if(k==='C')continue;const[X,Z]=wp(FIELD[k][2]);figs.push([Z,fig(X,Z,c,TCOL[pt()],'')])}
  // 주자는 다음 베이스 쪽으로 리드(견제한 공에는 베이스에 붙어 있음)
  // 견제받은 주자는 베이스에 붙되 다음 베이스 쪽으로 반걸음(수비수와 겹치지 않게)
  bases.forEach((o,i)=>{if(o){const ld=nolead&&pX(o)!=='flash'?NOLEAD_VIS:LEAD/BG,[X,Z]=lerp(wp(BASES[i+1]),wp(BASES[(i+2)%4]),ld);figs.push([Z,(!V&&G.bsa&&G.bsa.flash&&pX(o)==='flash'?aura(X,Z,c):'')+fig(X,Z,c,TCOL[bt()],'')])}});
  figs.sort((a,b)=>b[0]-a[0]).forEach(f=>s+=f[1]);
  return s+batterFig();
}
// 타석의 타자(포수 뒤 시점): 우타는 화면 왼쪽, 좌타는 오른쪽 타석
function batterFig(){
  if(!G)return'';const R=rhb(),[u,d]=TCOL[bt()];
  const g=`<g opacity=".96">
    <ellipse cx="46" cy="566" rx="34" ry="7" fill="rgba(0,0,0,.25)"/>
    <path d="M30 470 L24 562 L38 562 L44 500 L50 562 L64 562 L60 470 Z" fill="#e9edf3" stroke="#9aa6b8" stroke-width="1"/>
    <path d="M24 404 Q46 392 68 404 L64 474 L28 474 Z" fill="${u}"/>
    <rect x="28" y="466" width="36" height="7" fill="#1d2433"/>
    <circle cx="47" cy="388" r="15" fill="${d}"/><path d="M33 390 Q47 372 62 388 L66 392 L33 392 Z" fill="${d}"/>
    <path d="M64 410 Q80 404 82 392" stroke="${u}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M30 412 Q60 412 80 394" stroke="${u}" stroke-width="8" fill="none" stroke-linecap="round"/>
    <circle cx="81" cy="392" r="5" fill="#f1c9a5"/>
    <line x1="80" y1="394" x2="58" y2="312" stroke="#b07a3c" stroke-width="7" stroke-linecap="round"/>
    <line x1="80" y1="394" x2="74" y2="372" stroke="#1d2433" stroke-width="7" stroke-linecap="round"/></g>`;
  const big=`<g transform="translate(-79 -580) scale(2.15)">${g}</g>`;
  return R?big:`<g transform="translate(400 0) scale(-1 1)">${big}</g>`;
}
// 견제 장면(높은 시점): 투수가 베이스로 던지고, 리드하던 주자는 걸어서(슬라이딩 없이) 귀루. 클로스 플레이처럼 심판이 판정
// fx={b,out,b0,ft}, t는 초. 공 도착 PICK_T, 주자 도착은 아웃이면 조금 늦게, 세이프면 조금 빨리
const PICK_T=1,PICK_COV={1:'1B',2:'SS',3:'3B'};
function scenePick(fx,t){
  const c=CAMS.def,b=fx.b,B=BASES[b],cov=PICK_COV[b],fc=TCOL[fx.ft],rc=TCOL[1-fx.ft],figs=[];let s='';
  const T=PICK_T,arr=T+(fx.out?.25:-.25),t0=.3; // t0: 공이 손을 떠나는 시각
  // 커버 수비수는 베이스 바로 옆(주자 반대쪽)
  const side=w=>[w[0]+(w[0]>wp(BASES[0])[0]-.1?.14:-.14),w[1]+.1];
  for(const k in FIELD){if(k==='C')continue;let p=wp(FIELD[k][2]),wind=null,run=null;
    if(k===cov){const f=Math.min(1,t/.8);p=lerp(wp(FIELD[k][2]),side(wp(B)),f);if(f<1)run=t*Math.PI*1.5+1}
    figs.push([p[1],fig(p[0],p[1],c,fc,fName(k,fx.ft),'',run,wind)])}
  // 주자: 견제받은 주자는 리드에서 베이스로 돌아옴, 다른 주자는 제자리
  fx.b0.forEach((o,i)=>{if(!o)return;const bb=i+1,L=lerp(wp(BASES[bb]),wp(BASES[(bb+1)%4]),LEAD/BG);
    if(bb!==b){figs.push([L[1]-.01,fig(L[0],L[1],c,rc,'')]);return}
    const st=.15,f=Math.max(0,Math.min(1,(t-st)/(arr-st))),e=f*f*(3-2*f),p=lerp(L,wp(B),e*.96),out=fx.out&&t>=T+.02;
    figs.push([p[1]-.01,fig(p[0],p[1],c,rc,out?'아웃':'',out?' opacity=".55"':'',f>0&&f<1?t*Math.PI*1.8:null)])});
  if(t>=T-1.4){const B0=wp(B),U=[B0[0]+(B0[0]>.1?.55:-.55),B0[1]-.08];figs.push([U[1],ump(U[0],U[1],c,t>=T+.02?(fx.out?'out':'safe'):null)])}
  figs.sort((a,b)=>b[0]-a[0]).forEach(f=>s+=f[1]);
  // 공: 투수 손 → 베이스(커버 수비수 글러브)
  const P0=wp(FIELD.P[2]),G1=side(wp(B));let bp,Y=.45;
  if(t<t0)bp=P0;else if(t<T){const g=(t-t0)/(T-t0);bp=lerp(P0,G1,g);Y=.45+.15*Math.sin(Math.PI*g);
    for(let j=1;j<=4;j++){const gg=Math.max(0,g-j*.06),q=lerp(P0,G1,gg),pq=P3(q[0],q[1],.45+.15*Math.sin(Math.PI*gg),c);s+=`<circle cx="${f1(pq[0])}" cy="${f1(pq[1])}" r="${f1(Math.max(2.5,pq[2]*.06)*(1-j*.15))}" fill="#fff" opacity="${(.5-j*.11).toFixed(2)}"/>`}}
  else bp=G1;
  const sh=P3(bp[0],bp[1],0,c),bb=P3(bp[0],bp[1],Y,c);
  s+=`<ellipse cx="${f1(sh[0])}" cy="${f1(sh[1])}" rx="${f1(sh[2]*.08)}" ry="${f1(sh[2]*.03)}" fill="#000" opacity=".4"/><circle cx="${f1(bb[0])}" cy="${f1(bb[1])}" r="${f1(Math.max(3.5,bb[2]*.07))}" fill="#fff" stroke="#e23b2e" stroke-width="1.5"/>`;
  return s;
}
// 수비 장면 (높은 시점) — 틱 t의 위치
const PRE=1.6; // 0틱 타구가 홈에서 낙구 지점까지 날아가는 연출 시간(틱 이전)
// 송구 연출 시각: 클로스 플레이는 판정과 맞게 공 도착을 살짝 당기거나(아웃) 늦춤(세이프)
function throwVis(pl,th){const c=pl.closes.find(c=>c.base===th.b&&Math.abs(c.T-th.at)<1e-6),va=th.at+(c?(c.safe?.45:-.45):0),
  dur=th.self?hd(th.from,BASES[th.b%4]):hd(th.from,BASES[th.b%4])/thrOf(th.who),ts=Math.max(th.ft,va-dur);return{va,ts}}
function sceneDef(df,t){
  const c=CAMS.def,fd=df.fd,pl=df.pl;let s='';
  const TH=pl?pl.throws.map(th=>({...th,...throwVis(pl,th)})):[];
  // 날아간 구간은 홈→낙구 지점 직선, 떨어진 뒤 굴러간 구간은 칸을 따라
  const H0=wp(BASES[0]),Ld=wp(fd.land),fa=fd.tk?Math.min(1,t/fd.tk):Math.min(1,Math.max(0,(t+PRE)/PRE)),roll=[];
  for(let i=fd.d;i<=Math.min(FS,fd.d+Math.min(fd.fly?FLY_ROLL:99,Math.max(0,Math.floor(Math.min(t,fd.t))-fd.tk)));i++)roll.push(wp(fd.path[i]));
  const line=(pts,op)=>`<polyline points="${pts.map(p=>pp(P3(p[0],p[1],0,c))).join(' ')}" fill="none" stroke="#fff" stroke-opacity="${op}" stroke-width="2" stroke-dasharray="2 5"/>`;
  s+=line([H0,lerp(H0,Ld,fa)],.55);if(roll.length>1)s+=line(roll,.85);
  const L=wp(fd.land),lp=P3(L[0],L[1],0,c);s+=`<ellipse cx="${f1(lp[0])}" cy="${f1(lp[1])}" rx="${f1(lp[2]*.4)}" ry="${f1(lp[2]*.14)}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/>`;
  const figs=[],mv=(a,b,f)=>lerp(wp(a),wp(b),Math.max(0,Math.min(1,f))),near=B=>{const w=wp(B);return[w[0]+(w[0]>wp(BASES[0])[0]-.1?.12:-.12),w[1]+.08]};
  // 연출용 출발: 판정상 반응(REACT) 뒤 도착 시각은 그대로 두고, 공이 뜨는 순간부터 천천히 움직이기 시작
  const S0=fd.tk?.3:-PRE*.6,vf=n=>n?Math.min(1,Math.max(0,(t-S0)/(REACT+n-S0))):1;
  for(const k in FIELD){if(k==='C')continue;let p=wp(FIELD[k][2]),run=null;const st=FIELD[k][2];
    let wind=null;
    if(k===fd.who){const n=hd(st,fd.pos),f=vf(Math.max(0,n-(fd.ext||0)));p=lerp(wp(st),wp(fd.pos),f);if(n&&f>0&&f<1)run=t*Math.PI*1.5;
      // 송구 준비 동작: 공을 잡은 뒤 던지기 전까지 던질 쪽으로 한두 걸음 내딛으며 팔을 뒤로 뺌(판정 시각은 그대로)
      const w0=fd.t,w1=fd.caught?fd.t+(fd.tag!=null?fd.tag:TAG_HOLD):fd.tt,th=TH.find(x=>x.who===k&&!x.self);
      if(th&&w1-w0>.2&&t>=w0&&t<w1+.15){const g=Math.min(1,(t-w0)/(w1-w0));p=lerp(wp(fd.pos),wp(BASES[th.b%4]),.07*g);wind=g;run=null}}
    // 커버하러 가는 수비수
    for(const th of TH)if(th.cov&&th.cov.k===k){const n=hd(st,BASES[th.b%4]);if(n){const f=vf(n);p=lerp(wp(st),near(BASES[th.b%4]),f);if(f>0&&f<1)run=t*Math.PI*1.5+2}}
    // 공을 들고 직접 뛰는 수비수
    for(const th of TH)if(th.self&&th.who===k&&t>th.ts){const f=(t-th.ts)/Math.max(.1,th.va-th.ts);p=mv(th.from,BASES[th.b%4],f);if(f<1)run=t*Math.PI*1.5}
    figs.push([p[1],fig(p[0],p[1],c,TCOL[pt()],fName(k,pt()),k===fd.who?' class="chase"':'',run,wind)])}
  if(pl)for(const x of pl.rs){
    const ld=x.lead||0,rn=x.run||RUN,tot=BG*rn*(x.fin-x.cur)-ld*rn,at=tt=>{const dd=ld+Math.max(0,Math.min(tot,tt-x.st))/rn,k=Math.min(Math.floor(dd/BG),3),f=(dd-BG*k)/BG;return lerp(wp(BASES[(x.cur+k)%4]),wp(BASES[(x.cur+k+1)%4]),f)};
    let p=at(t);const arr=x.st+tot,out=x.out&&t>=Math.max(arr,x.outT-.45);
    // 번개처럼: 플래시 둘레 오라, 달리는 동안 뒤로 노란 잔상
    const isF=pX(x.k)==='flash'&&(x.dash||G.bsa&&G.bsa.flash)&&!x.bat;
    if(x.dash&&t>x.st&&t<arr+.3){const d=Math.max(.04,(arr-x.st)/9);for(let i=5;i>=1;i--){const q=at(t-d*i);if(t-d*i<x.st)continue;figs.push([p[1]-.005+i*.001,fig(q[0],q[1],c,['#ffd21a','#fff3a0'],'',` opacity="${(.42-i*.07).toFixed(2)}"`)])}}
    if(isF&&!out&&!(x.fin>=4&&t>arr))figs.push([p[1]-.009,aura(p[0],p[1],c,t)]);
    // 홈인한 주자: 덕아웃(3루 쪽 뒤) 방향으로 걸어 나가며 사라짐
    if(x.fin>=4&&!x.out&&t>arr){const g=(t-arr)/1.1;if(g>=1)continue;const H=wp(BASES[0]),D=wp(BASES[3]);p=[H[0]+(D[0]-H[0])*.22*g,H[1]+(D[1]-H[1])*.22*g-.25*g];
      figs.push([p[1]-.01,fig(p[0],p[1],c,TCOL[bt()],'',` opacity="${(1-g).toFixed(2)}"`,t*Math.PI*1.2)]);continue}
    figs.push([p[1]-.01,fig(p[0],p[1],c,TCOL[bt()],out?'아웃':'',out?' opacity=".55"':'',t>x.st&&t<arr?t*Math.PI*1.5+x.cur:null)]);
  }
  if(fd.caught){
    // 잡힌 공: 타자는 1루로 뛰다가 잡히는 순간 아웃. 태그업이 없으면 주자는 리드했다가 귀루
    if(!pl){const b0=df.b0||[0,0,0],ret=Math.max(0,Math.min(1,(t-fd.t)/2));
      for(let i=1;i<=3;i++)if(b0[i-1]){const lead=.22*(t<fd.t?Math.min(1,t/2):1-ret),p=lerp(wp(BASES[i]),wp(BASES[(i+1)%4]),lead);
        figs.push([p[1]-.01,fig(p[0],p[1],c,TCOL[bt()],'',' ',t>fd.t&&ret<1?t*Math.PI*1.5+i:null)])}}
    const bt_=Math.min(Math.max(0,t-BAT_DELAY),fd.t-BAT_DELAY)/(BG*runOf(batKey())),p=lerp(wp(BASES[0]),wp(BASES[1]),Math.max(0,Math.min(1,bt_))),out=t>=fd.t;
    figs.push([p[1]-.01,fig(p[0],p[1],c,TCOL[bt()],out?'아웃':'',out?' opacity=".55"':'',!out&&t>BAT_DELAY?t*Math.PI*1.5:null)]);
  }
  if(pl)for(const cp of pl.closes)if(t>=cp.T-2.4){const B0=wp(BASES[cp.base%4]),U=[B0[0]+(B0[0]>.1?.55:-.55),B0[1]-.08];
    figs.push([U[1],ump(U[0],U[1],c,t>=cp.T+.02?(cp.safe?'safe':'out'):null)])}
  figs.sort((a,b)=>b[0]-a[0]).forEach(f=>s+=f[1]);
  // 공
  let bp,Y=0;
  if(t<0){const f=(t+PRE)/PRE;bp=lerp(H0,Ld,f);Y=(fd.fly?.45:.25)*Math.sin(Math.PI*f)}
  else if(t<fd.tk){bp=lerp(H0,Ld,t/fd.tk);Y=(fd.fly?1.6:.5)*Math.sin(Math.PI*t/fd.tk)+(fd.caught?.45*t/fd.tk:0)}
  else if(t<fd.t||(t===fd.t&&!fd.caught&&!pl)){const i=Math.floor(t);bp=lerp(wp(fd.at(i)),wp(fd.at(Math.min(i+1,fd.t))),t-i)}
  else{
    bp=wp(fd.pos);Y=.45;
    for(const th of TH){const B=BASES[th.b%4];
      if(t<th.ts){bp=wp(th.from);Y=.45;break}
      if(t<th.va){const f=(t-th.ts)/Math.max(.05,th.va-th.ts);
        if(th.self){bp=mv(th.from,B,f);Y=.45}
        else{const at=g=>[lerp(wp(th.from),wp(B),g),.45+.12*Math.sin(Math.PI*g)];[bp,Y]=at(f);
          for(let j=1;j<=4;j++){const[q,yy]=at(Math.max(0,f-j*.06)),g=P3(q[0],q[1],yy,c);s+=`<circle cx="${f1(g[0])}" cy="${f1(g[1])}" r="${f1(Math.max(2.5,g[2]*.06)*(1-j*.15))}" fill="#fff" opacity="${(.5-j*.11).toFixed(2)}"/>`}}
        break}
      bp=wp(B);Y=.45}
  }
  const sh=P3(bp[0],bp[1],0,c),b=P3(bp[0],bp[1],Y,c);
  s+=`<ellipse cx="${f1(sh[0])}" cy="${f1(sh[1])}" rx="${f1(sh[2]*.08)}" ry="${f1(sh[2]*.03)}" fill="#000" opacity=".4"/><circle cx="${f1(b[0])}" cy="${f1(b[1])}" r="${f1(Math.max(3.5,b[2]*.07))}" fill="#fff" stroke="#e23b2e" stroke-width="1.5"/>`;
  if(fd.caught&&t>=fd.t){const g=P3(...wp(fd.pos),.45,c),a=Math.min(1,(t-fd.t)/.35),R0=g[2]*(.15+.6*a);
    if(a<1)s+=`<circle cx="${f1(g[0])}" cy="${f1(g[1])}" r="${f1(R0)}" fill="none" stroke="#ffe680" stroke-width="${f1(3*(1-a)+1)}" opacity="${(1-a).toFixed(2)}"/>`;
  }
  return s;
}

