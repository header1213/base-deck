// 경기장 그림(SVG): 카메라·구장·선수·타격/수비 장면·수비 연출
// ───────── 화면 ─────────
const TCOL=[['#074CA1','#04306a'],['#EA0029','#8a0018']]; // 원정 파랑, 홈 빨강 (상의, 모자)
const CAMS={bat:{H0:61,f:136,h:1.33,d:.3},def:{H0:60,f:185,h:3.6,d:2}};
const wp=p=>{const q=(p[0]-(FS-10))/2,r=p[1]/2;return[0.866*(q+r)-4.33,2.5-0.5*(q-r)]}; // 화면 좌표는 예전 6칸 보드 크기 그대로
const lerp=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
function P3(X,Z,Y,c){if(glNow()&&(c===CAMS.bat||c===CAMS.def))return glP3(X,Z,Y,c);const z=Math.max(.15,Z+c.d);return[200+c.f*X/z,c.H0+c.f*(c.h-Y)/z,c.f/z]}
const f1=n=>n.toFixed(1), pp=a=>f1(a[0])+','+f1(a[1]);
function poly(pts,c,attr){return`<polygon points="${pts.map(p=>pp(P3(p[0],p[1],p[2]||0,c))).join(' ')}" ${attr}/>`}

// 선수 그림
// 말 크기: 수비 장면(높은 시점)은 거리에 따른 크기 차이를 줄임. 투수 근처(s≈62)는 그대로, 가까운 포수는 작게·먼 외야수는 크게
const figK=(s,c)=>glNow()?s*GCAM[c===CAMS.def?'def':'bat'].S:c===CAMS.def?34*Math.pow(s/62,.55):s*.55;
// 번개처럼(플래시 필살기) 오라: 몸 둘레 노란 빛과 작은 전기 불꽃. ph가 있으면 그 값으로 깜빡임(재생 중), 없으면 CSS로 깜빡임
function aura(X,Z,c,ph=null){const[x,y,s]=P3(X,Z,0,c),k=figK(s,c),a0=ph==null?0:ph*4,op=ph==null?1:.7+.3*Math.abs(Math.sin(ph*7)),sw=f1(Math.max(1,k*.035));
  const zz=a=>{const cx=x+Math.cos(a)*k*.36,cy=y-k*.55+Math.sin(a)*k*.5;return`<path d="M${f1(cx)},${f1(cy-k*.1)}l${f1(k*.07)},${f1(k*.08)}l${f1(-k*.08)},${f1(k*.02)}l${f1(k*.07)},${f1(k*.1)}" fill="none" stroke="#fff6b0" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`};
  return`<g${ph==null?' class="aura"':''} opacity="${op.toFixed(2)}"><ellipse cx="${f1(x)}" cy="${f1(y-k*.5)}" rx="${f1(k*.38)}" ry="${f1(k*.64)}" fill="#ffe14d" opacity=".3"/><ellipse cx="${f1(x)}" cy="${f1(y-k*.5)}" rx="${f1(k*.38)}" ry="${f1(k*.64)}" fill="none" stroke="#ffd21a" stroke-width="${sw}" opacity=".75"/>${zz(a0+.6)}${zz(a0+2.9)}${zz(a0+4.6)}</g>`}
// 선수 모델: 보드게임 말(받침·종 모양 몸) + 꼬마 얼굴 + 스티커 흰 테두리
// role: 역할군(jet·laser·cannon·drill). 이름판 왼쪽 역할군 색 띠는 늘 표시. 상점 스킨(SKIN.on, 하나만): hat(머리 장식) | ring(받침 색) | chest(가슴 엠블럼) | null
const RCOL={jet:'#2f6fed',laser:'#16a35a',cannon:'#e5484d',drill:'#d49400'};
const SKINS={hat:{n:'머리 장식',d:'모자 장식: 제트 날개 · 레이저 고글 · 캐논 포신 · 드릴 뿔',price:0},ring:{n:'받침 색',d:'말 받침 윗면이 역할군 색',price:0},chest:{n:'가슴 엠블럼',d:'몸 가운데 역할군 색 아이콘',price:0}};
const SKIN={own:[],on:null};
try{const v=JSON.parse(localStorage.getItem('sbb-skin'));if(v&&Array.isArray(v.own)){SKIN.own=[...new Set(v.own.filter(k=>SKINS[k]))];if(SKINS[v.on]&&SKIN.own.includes(v.on))SKIN.on=v.on}}catch(e){}
const skinSave=()=>{try{localStorage.setItem('sbb-skin',JSON.stringify(SKIN))}catch(e){}};
const PSKIN='#f0c9a0',PINK='#1d2433';
const lighten=(h,p)=>{const n=parseInt(h.slice(1),16),f=v=>Math.round(v+(255-v)*p);return'#'+[n>>16,n>>8&255,n&255].map(f).map(v=>v.toString(16).padStart(2,'0')).join('')};
function roleIcon(r,x,y,u){const sw=f1(Math.max(.6,u*.22)),W='#fff';
  if(r==='jet')return`<path d="M${f1(x+u*.15)},${f1(y-u*.75)}L${f1(x-u*.35)},${f1(y+u*.1)}H${f1(x+u*.05)}L${f1(x-u*.15)},${f1(y+u*.75)}L${f1(x+u*.35)},${f1(y-u*.1)}H${f1(x-u*.05)}Z" fill="${W}"/>`;
  if(r==='laser')return`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(u*.45)}" fill="none" stroke="${W}" stroke-width="${sw}"/><path d="M${f1(x)},${f1(y-u*.8)}V${f1(y+u*.8)}M${f1(x-u*.8)},${f1(y)}H${f1(x+u*.8)}" stroke="${W}" stroke-width="${sw}"/>`;
  if(r==='cannon')return`<circle cx="${f1(x-u*.1)}" cy="${f1(y+u*.1)}" r="${f1(u*.5)}" fill="${W}"/><path d="M${f1(x+u*.25)},${f1(y-u*.25)}l${f1(u*.4)},${f1(-u*.4)}" stroke="${W}" stroke-width="${sw}" stroke-linecap="round"/>`;
  return`<path d="M${f1(x-u*.55)},${f1(y-u*.6)}H${f1(x+u*.55)}L${f1(x)},${f1(y+u*.85)}Z" fill="${W}"/>`}
// 말 몸통(발끝 x,y, 크기 k). back: 뒤에서 본 모습(헬멧, 얼굴·머리 장식 없음. 타자 클로즈업용 — 투구판을 가리지 않게)
function pawn(x,y,k,col,role,mode,back){
  const R=(X,Y,w,h,r,f,o='')=>`<rect x="${f1(X)}" y="${f1(Y)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(r)}" fill="${f}"${o}/>`,C=(X,Y,r,f,o='')=>`<circle cx="${f1(X)}" cy="${f1(Y)}" r="${f1(r)}" fill="${f}"${o}/>`,E=(X,Y,a,b,f,o='')=>`<ellipse cx="${f1(X)}" cy="${f1(Y)}" rx="${f1(a)}" ry="${f1(b)}" fill="${f}"${o}/>`;
  const rc=role&&RCOL[role];let b='',front='';
  b+=E(x,y-k*.05,k*.27,k*.08,col[1])+R(x-k*.27,y-k*.14,k*.54,k*.09,0,col[1])+E(x,y-k*.14,k*.27,k*.08,mode==='ring'&&rc?rc:lighten(col[0],.15));
  b+=`<path d="M${f1(x-k*.21)},${f1(y-k*.14)}Q${f1(x-k*.17)},${f1(y-k*.46)} ${f1(x-k*.08)},${f1(y-k*.6)}L${f1(x+k*.08)},${f1(y-k*.6)}Q${f1(x+k*.17)},${f1(y-k*.46)} ${f1(x+k*.21)},${f1(y-k*.14)}Z" fill="${col[0]}"/>`+E(x,y-k*.6,k*.13,k*.04,col[1]);
  if(mode==='hat'&&rc&&!back){
    if(role==='jet')for(const g of[-1,1]){const bx=x+g*k*.16,by=y-k*.86;b+=`<path d="M${f1(bx)},${f1(by)}C${f1(bx+g*k*.1)},${f1(by-k*.04)} ${f1(bx+g*k*.2)},${f1(by-k*.12)} ${f1(bx+g*k*.24)},${f1(by-k*.22)}C${f1(bx+g*k*.15)},${f1(by-k*.19)} ${f1(bx+g*k*.12)},${f1(by-k*.16)} ${f1(bx+g*k*.09)},${f1(by-k*.13)}C${f1(bx+g*k*.11)},${f1(by-k*.1)} ${f1(bx+g*k*.13)},${f1(by-k*.08)} ${f1(bx+g*k*.15)},${f1(by-k*.06)}C${f1(bx+g*k*.09)},${f1(by-k*.05)} ${f1(bx+g*k*.04)},${f1(by+k*.02)} ${f1(bx)},${f1(by+k*.04)}Z" fill="#fff"/>`}
    if(role==='cannon')b+=`<g transform="rotate(-25 ${f1(x)} ${f1(y-k*.96)})">${R(x-k*.05,y-k*1.17,k*.1,k*.22,k*.03,'#3b4252')+R(x-k*.065,y-k*1.2,k*.13,k*.05,k*.02,'#2a303c')+R(x-k*.05,y-k*1.07,k*.1,k*.03,0,rc)}</g>`;
    if(role==='drill')b+=`<path d="M${f1(x-k*.08)},${f1(y-k*.95)}L${f1(x)},${f1(y-k*1.2)}L${f1(x+k*.08)},${f1(y-k*.95)}Z" fill="${rc}"/>`;
  }
  b+=back?C(x,y-k*.77,k*.17,col[1])+E(x,y-k*.62,k*.1,k*.04,PSKIN):C(x,y-k*.77,k*.17,PSKIN);
  b+=`<path d="M${f1(x-k*.175)},${f1(y-k*.8)}a${f1(k*.175)},${f1(k*.175)} 0 0 1 ${f1(k*.35)},0z" fill="${col[1]}"/>`;
  b+=back?`<path d="M${f1(x-k*.175)},${f1(y-k*.8)}a${f1(k*.175)},${f1(k*.12)} 0 0 0 ${f1(k*.35)},0z" fill="${col[1]}"/>`:E(x,y-k*.8,k*.2,k*.045,col[1]);
  if(mode==='hat'&&role==='laser'&&!back)front+=R(x-k*.13,y-k*.9,k*.26,k*.075,k*.035,'#2a303c')+R(x-k*.11,y-k*.89,k*.09,k*.055,k*.025,rc)+R(x+k*.02,y-k*.89,k*.09,k*.055,k*.025,rc);
  if(mode==='chest'&&rc)b+=C(x,y-k*.38,k*.085,rc);
  if(mode==='hat'&&role==='drill'&&!back)front+=`<path d="M${f1(x-k*.06)},${f1(y-k*1.0)}L${f1(x+k*.065)},${f1(y-k*1.04)}M${f1(x-k*.035)},${f1(y-k*1.08)}L${f1(x+k*.04)},${f1(y-k*1.11)}" stroke="#8a5f00" stroke-width="${f1(Math.max(.5,k*.018))}"/>`;
  const face=back?'':C(x-k*.06,y-k*.73,k*.022,PINK)+C(x+k*.06,y-k*.73,k*.022,PINK)+E(x-k*.1,y-k*.68,k*.03,k*.017,'#f08f8f',' opacity=".55"')+E(x+k*.1,y-k*.68,k*.03,k*.017,'#f08f8f',' opacity=".55"');
  const icon=mode==='chest'&&rc?roleIcon(role,x,y-k*.38,k*.07):'';
  const W=f1(Math.min(6,Math.max(1.6,k*.1))),w=f1(Math.min(2.4,Math.max(.7,k*.03)));
  return`<g stroke="#fff" stroke-width="${W}" stroke-linejoin="round">${b}${front}</g><g stroke="#0d1626" stroke-width="${w}" stroke-linejoin="round">${b}</g>${face}${front}${icon}`}
// 이름표: 어두운 반투명 이름판, 왼쪽 끝에 역할군 색 띠
// 글자 크기는 이름 길이와 관계없이, 원근에 따라서도 9~11로만 조금 변함. '아웃' 표시는 이름판 없이 글자만
function nameTag(x,y,k,lab,role){let tx='';const ty=y+k*.32+7;
  if(lab&&lab!=='아웃'){const fs=Math.min(11,Math.max(9,9+(k-14)*.05)),n=String(lab).length,rc=role&&RCOL[role],sw=rc?fs*.3:0,
      w=fs*n+fs*.9+sw,h=fs*1.4,cx=Math.max(w/2+3,Math.min(397-w/2,x)),X=cx-w/2,Y=ty-fs*1.02; // 이름판은 화면(시야 폭 400) 안쪽으로
    tx=`<rect x="${f1(X)}" y="${f1(Y)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(h*.3)}" fill="#0d1626" fill-opacity=".78"/>${rc?`<rect x="${f1(X)}" y="${f1(Y)}" width="${f1(sw)}" height="${f1(h)}" rx="${f1(sw*.45)}" fill="${rc}"/>`:''}<text x="${f1(cx+sw/2)}" y="${f1(ty)}" text-anchor="middle" font-size="${f1(fs)}" font-weight="700" fill="#fff">${lab}</text>`}
  else if(lab)tx=`<text x="${f1(x)}" y="${f1(ty)}" text-anchor="middle" font-size="${f1(Math.max(8,k*.28))}" font-weight="700" fill="#fff" stroke="#0d1626" stroke-width="3" paint-order="stroke">${lab}</text>`;
  return tx}
function fig(X,Z,c,col,lab,extra='',run=null,wind=null,role=null){
  const[x,y,s]=P3(X,Z,0,c),k=figK(s,c),mode=SKIN.on;
  // 달리기: 통통 뛰며 앞뒤로 기울어짐. 송구 준비(wind 0→1): 통~통 두 번 가볍게 뛰고, 머리 위 막대가 차오름
  if(run!=null)extra+=` transform="translate(0 ${f1(-Math.abs(Math.sin(run))*k*.14)}) rotate(${f1(Math.sin(run)*8)} ${f1(x)} ${f1(y)})"`;
  else if(wind!=null&&wind<1)extra+=` transform="translate(0 ${f1(-Math.abs(Math.sin(wind*Math.PI*2))*k*.1)})"`;
  const bar=wind!=null?(()=>{const w=Math.max(16,k*.7),h=Math.max(4,k*.1),bx=x-w/2,by=y-k*1.28-h;return`<rect x="${f1(bx-1)}" y="${f1(by-1)}" width="${f1(w+2)}" height="${f1(h+2)}" rx="${f1(h/2+1)}" fill="#0d1626" opacity=".75"/><rect x="${f1(bx)}" y="${f1(by)}" width="${f1(w*Math.min(1,wind))}" height="${f1(h)}" rx="${f1(h/2)}" fill="${wind>=1?'#7fe39a':'#ffe680'}"/>`})():'';
  const tx=nameTag(x,y,k,lab,role);
  // 3D 경기장이면 말은 WebGL이 그리고, 여기서는 막대와 이름표만
  if(GL3.rec){const op=/opacity="([\d.]+)"/.exec(extra);GL3.rec.push({t:'p',X,Z,col,run,wind,role,mode,op:op?+op[1]:1,glove:col===TCOL[pt()]});return bar+tx}
  return`<g${extra}><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(k*.3)}" ry="${f1(k*.08)}" fill="#000" opacity=".3"/>${pawn(x,y,k,col,role,mode)}${bar}${tx}</g>`;
}
// 그 팀에서 수비 위치 k를 맡은 선수의 역할군(그림용. 판정의 fcX와 달리 관통과 관계없이)
const roleAt=(k,t)=>{if(!G||!G.lpos)return null;const i=G.lpos[t].indexOf(k);return i>=0?cX(G.lu[t][i]):null};

// 수비수 이름표: 수비 팀 타순에서 그 위치를 맡은 선수 이름(투수·빈칸은 위치 이름)
const fName=(k,t)=>{const i=G&&G.lpos?G.lpos[t].indexOf(k):-1,P=i>=0&&PLAYERS[G.lu[t][i]];return P?P.n:FIELD[k][0]};
// 심판: call = null(대기) | 'safe'(양팔 벌림) | 'out'(주먹 들기)
function ump(X,Z,c,call){
  const[x,y,s]=P3(X,Z,0,c),k=figK(s,c),col=['#2b303b','#15181f'],W=f1(Math.min(6,Math.max(1.6,k*.1))),w=f1(Math.min(2.4,Math.max(.7,k*.03)));
  // 팔(몸 뒤에서 나옴): 각도 0 = 아래로. 세이프는 양팔 수평, 아웃은 오른팔(화면 오른쪽)을 들어 주먹
  const arm=(g,ang,L=k*.3)=>{const sx=x+g*k*.12,sy=y-k*.5;return`<g transform="rotate(${ang} ${f1(sx)} ${f1(sy)})"><rect x="${f1(sx-k*.05)}" y="${f1(sy-k*.04)}" width="${f1(k*.1)}" height="${f1(L)}" rx="${f1(k*.05)}" fill="${col[0]}"/><circle cx="${f1(sx)}" cy="${f1(sy+L)}" r="${f1(k*.055)}" fill="${PSKIN}"/></g>`};
  const arms=call==='safe'?arm(-1,90)+arm(1,-90):call==='out'?arm(-1,18)+arm(1,-138,k*.4):arm(-1,16)+arm(1,-16);
  // 마스크: 얼굴 앞 철망
  const mk=`<path d="M${f1(x-k*.12)},${f1(y-k*.75)}H${f1(x+k*.12)}M${f1(x-k*.11)},${f1(y-k*.69)}H${f1(x+k*.11)}M${f1(x-k*.035)},${f1(y-k*.79)}V${f1(y-k*.63)}M${f1(x+k*.035)},${f1(y-k*.79)}V${f1(y-k*.63)}" stroke="#15181f" stroke-width="${f1(Math.max(.6,k*.022))}" stroke-linecap="round" fill="none"/>`;
  const say=call?`<text x="${f1(x)}" y="${f1(y-k*1.35)}" text-anchor="middle" font-size="${f1(Math.max(11,k*.34))}" font-weight="700" fill="${call==='safe'?'#7fe39a':'#ff8a80'}" stroke="#0d1626" stroke-width="3" paint-order="stroke">${call==='safe'?'세이프':'아웃'}</text>`:'';
  if(GL3.rec){GL3.rec.push({t:'u',X,Z,call});return say}
  return`<g><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(k*.3)}" ry="${f1(k*.08)}" fill="#000" opacity=".3"/>
  <g stroke="#fff" stroke-width="${W}" stroke-linejoin="round">${arms}</g><g stroke="#0d1626" stroke-width="${w}">${arms}</g>${pawn(x,y,k,col,null,'none')}${mk}
  ${say}</g>`;
}
// 경기장: 하늘, 관중석, 펜스, 육각 필드, 베이스
function stadium(c,id='g'){
  if(glNow())return''; // 3D 경기장은 js/gl.js가 그림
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
  const c=CAMS.bat,bases=V?V.bases:G.bases,nolead=V?V.nolead:G.nolead;glBegin(c);let s=stadium(c);const figs=[];
  // 이름표(전략 정보): 투수 차례에는 내 수비수 이름, 타자 차례에는 우리 주자 이름. 상대 화면에는 보이지 않음
  const nmF=!V&&G.phase==='pitch'&&human(pt()),nmR=!V&&(G.phase==='bat'||G.phase==='zan')&&human(bt());
  const tags=[],tag=(X,Z,lab,role)=>{if(!lab)return;const[x,y,sz]=P3(X,Z,0,c);tags.push(nameTag(x,y,figK(sz,c),lab,role))}; // 이름표는 타자 그림 위에(가려지지 않게)
  for(const k in FIELD){if(k==='C')continue;const[X,Z]=wp(FIELD[k][2]);figs.push([Z,fig(X,Z,c,TCOL[pt()],'','',null,null,roleAt(k,pt()))]);if(nmF&&k!=='P')tag(X,Z,fName(k,pt()),roleAt(k,pt()))}
  // 주자는 다음 베이스 쪽으로 리드(견제한 공에는 베이스에 붙어 있음)
  // 견제받은 주자는 베이스에 붙되 다음 베이스 쪽으로 반걸음(수비수와 겹치지 않게)
  bases.forEach((o,i)=>{if(o){const ld=nolead&&pX(o)!=='flash'&&pX(o)!=='ghost'?NOLEAD_VIS:LEAD/BG,[X,Z]=lerp(wp(BASES[i+1]),wp(BASES[(i+2)%4]),ld);figs.push([Z,(!V&&G.bsa&&G.bsa.flash&&pX(o)==='flash'?aura(X,Z,c):'')+fig(X,Z,c,TCOL[bt()],'','',null,null,cX(o))]);if(nmR)tag(X,Z,PLAYERS[o]?PLAYERS[o].n:'주자',cX(o))}});
  figs.sort((a,b)=>b[0]-a[0]).forEach(f=>s+=f[1]);
  s+=batterFig()+tags.join('');glEnd();return s;
}
// 타석의 타자(포수 뒤 시점): 우타는 화면 왼쪽, 좌타는 오른쪽 타석
function batterFig(){
  if(!G)return'';const R=rhb(),col=TCOL[bt()],role=cX(batKey()),mode=SKIN.on,rc=role&&RCOL[role];
  if(GL3.rec){GL3.rec.push({t:'bt',R,col,role,mode});if(G.phase==='result'&&G.res&&G.res.a&&G.res.a.type==='swing'&&GL3.swr!==G.res){GL3.swr=G.res;GL3.sw=performance.now()}return''}
  // 타석에 선 말(포수 뒤에서 본 등 쪽). 좌표는 원래 타자 그림의 기준 칸(아래에서 2.15배로 키움). 우타 기준, 좌타는 좌우 반전
  const body=lighten(col[0],.0),shade='rgba(0,0,0,.18)',BAT='#c8955a',BAT2='#9b6a35';
  // 배트: 손잡이(손 아래 노브)에서 위쪽 머리 뒤로 굵어지는 모양
  const bx0=92,by0=446,bx1=54,by1=318,dx=bx1-bx0,dy=by1-by0,L=Math.hypot(dx,dy),nx=-dy/L,ny=dx/L,P=(t,wd)=>[bx0+dx*t+nx*wd,by0+dy*t+ny*wd];
  const bp=[P(0,3),P(.45,3.6),P(.75,6.5),P(.97,7),P(.97,-7),P(.75,-6.5),P(.45,-3.6),P(0,-3)],bpath=`M${bp.map(q=>q.map(f1).join(',')).join('L')}Z`,tip=P(.97,0);
  const sh=[];
  sh.push(`<ellipse cx="46" cy="556" rx="50" ry="13" fill="${col[1]}"/><rect x="-4" y="541" width="100" height="15" fill="${col[1]}"/><ellipse cx="46" cy="541" rx="50" ry="13" fill="${mode==='ring'&&rc?rc:lighten(col[0],.15)}"/>`);
  sh.push(`<path d="M6,541 C10,500 18,462 34,444 L58,444 C74,462 82,500 86,541 Z" fill="${body}"/>`);
  sh.push(`<path d="M86,541 C82,500 74,462 58,444 L52,444 C64,470 70,505 70,541 Z" fill="${shade}"/>`);
  // 뒤로 든 팔(오른쪽 어깨 → 손)
  sh.push(`<path d="M60,452 C70,448 80,440 86,430 L96,436 C90,452 76,466 64,470 Z" fill="${body}"/>`);
  // 헬멧(귀덮개가 투수 쪽)과 목
  sh.push(`<ellipse cx="46" cy="444" rx="17" ry="6" fill="${col[1]}"/>`);
  sh.push(`<path d="M17,414 A29,29 0 0 1 75,410 L79,420 C80,430 74,436 66,437 L30,438 C22,434 17,426 17,414 Z" fill="${col[1]}"/>`);
  sh.push(`<path d="M75,410 C84,409 90,412 92,416 C86,418 80,419 77,419 Z" fill="${col[1]}"/>`);
  sh.push(`<path d="${bpath}" fill="${BAT}"/><ellipse cx="${f1(bx0+nx*0)}" cy="${f1(by0)}" rx="5.5" ry="3.5" transform="rotate(${f1(Math.atan2(dy,dx)*180/Math.PI+90)} ${bx0} ${by0})" fill="${BAT2}"/>`);
  sh.push(`<circle cx="90" cy="440" r="7.5" fill="#f4f5f7"/><circle cx="86" cy="430" r="7.5" fill="#f4f5f7"/>`);
  const shapes=sh.join('');
  const det=`<path d="M24,420 A24,22 0 0 1 46,392" stroke="#fff" stroke-opacity=".35" stroke-width="4" fill="none" stroke-linecap="round"/>`+
    `<path d="${`M${P(.5,-1).map(f1)}L${P(.93,-4).map(f1)}`}" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>`+
    (mode==='chest'&&rc?`<circle cx="46" cy="478" r="9" fill="${rc}" stroke="#0d1626" stroke-width="1.5"/>${roleIcon(role,46,478,7.5)}`:'');
  const g=`<g opacity=".97" transform="translate(42 562) scale(.8) translate(-46 -562)"><ellipse cx="48" cy="562" rx="58" ry="11" fill="rgba(0,0,0,.25)"/><g stroke="#fff" stroke-width="6" stroke-linejoin="round">${shapes}</g><g stroke="#0d1626" stroke-width="2.2" stroke-linejoin="round">${shapes}</g>${det}</g>`;
  const big=`<g transform="translate(-79 -580) scale(2.15)">${g}</g>`;
  return R?big:`<g transform="translate(400 0) scale(-1 1)">${big}</g>`;
}
// 공(땅 그림자 + 공). 3D 경기장이면 위치만 기록
function ballSvg(p,Y,c){
  if(GL3.rec){GL3.rec.push({t:'b',X:p[0],Z:p[1],Y});return''}
  const sh=P3(p[0],p[1],0,c),b=P3(p[0],p[1],Y,c);
  return`<ellipse cx="${f1(sh[0])}" cy="${f1(sh[1])}" rx="${f1(sh[2]*.08)}" ry="${f1(sh[2]*.03)}" fill="#000" opacity=".4"/><circle cx="${f1(b[0])}" cy="${f1(b[1])}" r="${f1(Math.max(3.5,b[2]*.07))}" fill="#fff" stroke="#e23b2e" stroke-width="1.5"/>`}
// 견제 장면(높은 시점): 투수가 베이스로 던지고, 리드하던 주자는 걸어서(슬라이딩 없이) 귀루. 클로스 플레이처럼 심판이 판정
// fx={b,out,b0,ft}, t는 초. 공 도착 PICK_T, 주자 도착은 아웃이면 조금 늦게, 세이프면 조금 빨리
const PICK_T=1,PICK_COV={1:'1B',2:'SS',3:'3B'};
function scenePick(fx,t){
  const c=CAMS.def,b=fx.b,B=BASES[b],cov=PICK_COV[b],fc=TCOL[fx.ft],rc=TCOL[1-fx.ft],figs=[];let s='';glBegin(c);
  const T=PICK_T,arr=T+(fx.out?.25:-.25),t0=.3; // t0: 공이 손을 떠나는 시각
  // 커버 수비수는 베이스 바로 옆(주자 반대쪽)
  const side=w=>[w[0]+(w[0]>wp(BASES[0])[0]-.1?.14:-.14),w[1]+.1];
  for(const k in FIELD){if(k==='C')continue;let p=wp(FIELD[k][2]),wind=null,run=null;
    if(k===cov){const f=Math.min(1,t/.8);p=lerp(wp(FIELD[k][2]),side(wp(B)),f);if(f<1)run=t*Math.PI*1.5+1}
    figs.push([p[1],fig(p[0],p[1],c,fc,fName(k,fx.ft),'',run,wind,roleAt(k,fx.ft))])}
  // 주자: 견제받은 주자는 리드에서 베이스로 돌아옴, 다른 주자는 제자리
  fx.b0.forEach((o,i)=>{if(!o)return;const bb=i+1,L=lerp(wp(BASES[bb]),wp(BASES[(bb+1)%4]),LEAD/BG);
    if(bb!==b){figs.push([L[1]-.01,fig(L[0],L[1],c,rc,'','',null,null,cX(o))]);return}
    const st=.15,f=Math.max(0,Math.min(1,(t-st)/(arr-st))),e=f*f*(3-2*f),p=lerp(L,wp(B),e*.96),out=fx.out&&t>=T+.02;
    figs.push([p[1]-.01,fig(p[0],p[1],c,rc,out?'아웃':'',out?' opacity=".55"':'',f>0&&f<1?t*Math.PI*1.8:null,null,cX(o))])});
  if(t>=T-1.4){const B0=wp(B),U=[B0[0]+(B0[0]>.1?.55:-.55),B0[1]-.08];figs.push([U[1],ump(U[0],U[1],c,t>=T+.02?(fx.out?'out':'safe'):null)])}
  figs.sort((a,b)=>b[0]-a[0]).forEach(f=>s+=f[1]);
  // 공: 투수 손 → 베이스(커버 수비수 글러브)
  const P0=wp(FIELD.P[2]),G1=side(wp(B));let bp,Y=.45;
  if(t<t0)bp=P0;else if(t<T){const g=(t-t0)/(T-t0);bp=lerp(P0,G1,g);Y=.45+.15*Math.sin(Math.PI*g);
    if(!GL3.rec)for(let j=1;j<=4;j++){const gg=Math.max(0,g-j*.06),q=lerp(P0,G1,gg),pq=P3(q[0],q[1],.45+.15*Math.sin(Math.PI*gg),c);s+=`<circle cx="${f1(pq[0])}" cy="${f1(pq[1])}" r="${f1(Math.max(2.5,pq[2]*.06)*(1-j*.15))}" fill="#fff" opacity="${(.5-j*.11).toFixed(2)}"/>`}}
  else bp=G1;
  s+=ballSvg(bp,Y,c);glEnd();
  return s;
}
// 수비 장면 (높은 시점) — 틱 t의 위치
const PRE=1.6; // 0틱 타구가 홈에서 낙구 지점까지 날아가는 연출 시간(틱 이전)
// 송구 연출 시각: 클로스 플레이는 판정과 맞게 공 도착을 살짝 당기거나(아웃) 늦춤(세이프)
function throwVis(pl,th){const c=pl.closes.find(c=>c.base===th.b&&Math.abs(c.T-th.at)<1e-6),va=th.at+(c&&!c.near?(c.safe?.45:-.45):0),
  dur=th.self?hd(th.from,BASES[th.b%4]):hd(th.from,BASES[th.b%4])/thrOf(th.who),ts=Math.max(th.ft,va-dur);return{va,ts}}
// 아웃이 결정되어 보이는 순간: 공이 베이스에 (화면상) 닿는 때. 클로스 플레이 아웃은 공이 판정 시각보다 .45 먼저 닿게 그림
// 아슬아슬(near): 세이프는 주자가 닿는 순간, 아웃은 공이 닿는 순간
const closeCall=c=>c.near?(c.safe?c.a:c.T):c.safe?c.T:c.T-.45;
const outVis=(pl,x)=>{const c=pl.closes.find(c=>c.x===x);return c?closeCall(c):x.outT};
function sceneDef(df,t){
  const c=CAMS.def,fd=df.fd,pl=df.pl;let s='';glBegin(c);
  const TH=pl?pl.throws.map(th=>({...th,...throwVis(pl,th)})):[];
  // 날아간 구간은 홈→낙구 지점 직선, 떨어진 뒤 굴러간 구간은 칸을 따라
  const H0=wp(BASES[0]),Ld=wp(fd.land),fa=fd.tk?Math.min(1,t/fd.tk):Math.min(1,Math.max(0,(t+PRE)/PRE)),roll=[];
  for(let i=fd.d;i<=Math.min(FS,fd.d+Math.min(fd.fly?FLY_ROLL:99,Math.max(0,Math.floor(Math.min(t,fd.t))-fd.tk)));i++)roll.push(wp(fd.path[i]));
  const line=(pts,op)=>GL3.rec?(GL3.rec.push({t:'l',pts,op}),''):`<polyline points="${pts.map(p=>pp(P3(p[0],p[1],0,c))).join(' ')}" fill="none" stroke="#fff" stroke-opacity="${op}" stroke-width="2" stroke-dasharray="2 5"/>`;
  s+=line([H0,lerp(H0,Ld,fa)],.55);if(roll.length>1)s+=line(roll,.85);
  const L=wp(fd.land),lp=P3(L[0],L[1],0,c);if(GL3.rec)GL3.rec.push({t:'ring',X:L[0],Z:L[1]});else s+=`<ellipse cx="${f1(lp[0])}" cy="${f1(lp[1])}" rx="${f1(lp[2]*.4)}" ry="${f1(lp[2]*.14)}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/>`;
  const figs=[],mv=(a,b,f)=>lerp(wp(a),wp(b),Math.max(0,Math.min(1,f))),near=B=>{const w=wp(B);return[w[0]+(w[0]>wp(BASES[0])[0]-.1?.12:-.12),w[1]+.08]};
  // 연출용 출발: 판정상 반응(REACT) 뒤 도착 시각은 그대로 두고, 공이 뜨는 순간부터 천천히 움직이기 시작
  const S0=fd.tk?.3:-PRE*.6,vf=n=>n?Math.min(1,Math.max(0,(t-S0)/(REACT+n-S0))):1;
  for(const k in FIELD){const isC=k==='C',CB=[wp(BASES[0])[0]+.2,wp(BASES[0])[1]-.26];let p=isC?CB:wp(FIELD[k][2]),run=null;const st=FIELD[k][2];
    let wind=null;
    if(k===fd.who){const n=hd(st,fd.pos),f=vf(Math.max(0,n-(fd.ext||0)));p=lerp(wp(st),wp(fd.pos),f);if(n&&f>0&&f<1)run=t*Math.PI*1.5;
      // 송구 준비 동작: 공을 잡은 뒤 던지기 전까지 던질 쪽으로 한두 걸음 내딛으며 팔을 뒤로 뺌(판정 시각은 그대로)
      const w0=fd.t,w1=fd.caught?fd.t+(fd.tag!=null?fd.tag:TAG_HOLD):fd.tt,th=TH.find(x=>x.who===k&&!x.self);
      if(th&&w1-w0>.2&&t>=w0&&t<w1+.15){const g=Math.min(1,(t-w0)/(w1-w0));p=lerp(wp(fd.pos),wp(BASES[th.b%4]),.07*g);wind=g;run=null}}
    // 커버하러 가는 수비수
    // 포수: 홈 송구를 받으러 홈 플레이트 앞쪽으로 나옴
    if(isC)for(const th of TH)if(th.cov&&th.cov.k==='C'&&th.b%4===0){const f=Math.max(0,Math.min(1,(t-(th.va-1.3))/.8)),H=wp(BASES[0]);p=lerp(CB,[H[0]+.14,H[1]-.1],f);if(f>0&&f<1)run=t*Math.PI*1.5+2}
    for(const th of TH)if(!isC&&th.cov&&th.cov.k===k){const n=hd(st,BASES[th.b%4]);if(n){const f=vf(n);p=lerp(wp(st),near(BASES[th.b%4]),f);if(f>0&&f<1)run=t*Math.PI*1.5+2}}
    // 공을 들고 직접 뛰는 수비수
    for(const th of TH)if(th.self&&th.who===k&&t>th.ts){const f=(t-th.ts)/Math.max(.1,th.va-th.ts);p=isC&&th.from===BASES[0]?lerp([wp(BASES[0])[0]+.14,wp(BASES[0])[1]-.1],wp(BASES[th.b%4]),Math.min(1,f)):mv(th.from,BASES[th.b%4],f);if(f<1)run=t*Math.PI*1.5}
    figs.push([p[1],fig(p[0],p[1],c,TCOL[pt()],fName(k,pt()),k===fd.who?' class="chase"':'',run,wind,roleAt(k,pt()))])}
  if(pl)for(const x of pl.rs){
    const ld=x.lead||0,rn=x.run||RUN,tot=BG*rn*(x.fin-x.cur)-ld*rn,at=tt=>{const dd=ld+Math.max(0,Math.min(tot,tt-x.st))/rn,k=Math.min(Math.floor(dd/BG),3),f=(dd-BG*k)/BG;return lerp(wp(BASES[(x.cur+k)%4]),wp(BASES[(x.cur+k+1)%4]),f)};
    const ov=x.out?outVis(pl,x)+.02:1e9,out=t>=ov;let p=at(Math.min(t,ov));const arr=x.st+tot;
    // 번개처럼: 플래시 둘레 오라, 달리는 동안 뒤로 노란 잔상
    const isF=pX(x.k)==='flash'&&(x.dash||G.bsa&&G.bsa.flash)&&!x.bat;
    if(x.dash&&t>x.st&&t<arr+.3){const d=Math.max(.04,(arr-x.st)/9);for(let i=5;i>=1;i--){const q=at(t-d*i);if(t-d*i<x.st)continue;figs.push([p[1]-.005+i*.001,fig(q[0],q[1],c,['#ffd21a','#fff3a0'],'',` opacity="${(.42-i*.07).toFixed(2)}"`)])}}
    if(isF&&!out&&!(x.fin>=4&&t>arr))figs.push([p[1]-.009,aura(p[0],p[1],c,t)]);
    // 홈인한 주자: 덕아웃(3루 쪽 뒤) 방향으로 걸어 나가며 사라짐. 장면 끝(마지막 도착 +0.6)보다 먼저 완전히 사라지게 0.5 동안
    if(x.fin>=4&&!x.out&&t>arr){const g=(t-arr)/.5;if(g>=1)continue;const H=wp(BASES[0]),D=wp(BASES[3]);p=[H[0]+(D[0]-H[0])*.22*g,H[1]+(D[1]-H[1])*.22*g-.25*g];
      figs.push([p[1]-.01,fig(p[0],p[1],c,TCOL[bt()],'',` opacity="${(1-g).toFixed(2)}"`,t*Math.PI*1.2,null,cX(x.k))]);continue}
    figs.push([p[1]-.01,fig(p[0],p[1],c,TCOL[bt()],out?'아웃':'',out?' opacity=".55"':'',!out&&t>x.st&&t<arr?t*Math.PI*1.5+x.cur:null,null,cX(x.k))]);
  }
  if(fd.caught){
    // 잡힌 공: 타자는 1루로 뛰다가 잡히는 순간 아웃. 태그업이 없으면 주자는 리드했다가 귀루
    if(!pl){const b0=df.b0||[0,0,0],ret=Math.max(0,Math.min(1,(t-fd.t)/2));
      for(let i=1;i<=3;i++)if(b0[i-1]){const lead=.22*(t<fd.t?Math.min(1,t/2):1-ret),p=lerp(wp(BASES[i]),wp(BASES[(i+1)%4]),lead);
        figs.push([p[1]-.01,fig(p[0],p[1],c,TCOL[bt()],'',' ',t>fd.t&&ret<1?t*Math.PI*1.5+i:null,null,cX(b0[i-1]))])}}
    const bt_=Math.min(Math.max(0,t-BAT_DELAY),fd.t-BAT_DELAY)/(BG*RUN),p=lerp(wp(BASES[0]),wp(BASES[1]),Math.max(0,Math.min(1,bt_))),out=t>=fd.t;
    figs.push([p[1]-.01,fig(p[0],p[1],c,TCOL[bt()],out?'아웃':'',out?' opacity=".55"':'',!out&&t>BAT_DELAY?t*Math.PI*1.5:null,null,cX(batKey()))]);
  }
  if(pl)for(const cp of pl.closes)if(t>=cp.T-2.4){const B0=wp(BASES[cp.base%4]),U=[B0[0]+(B0[0]>.1?.55:-.55),B0[1]-.08];
    figs.push([U[1],ump(U[0],U[1],c,t>=closeCall(cp)+.02?(cp.safe?'safe':'out'):null)])}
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
          if(!GL3.rec)for(let j=1;j<=4;j++){const[q,yy]=at(Math.max(0,f-j*.06)),g=P3(q[0],q[1],yy,c);s+=`<circle cx="${f1(g[0])}" cy="${f1(g[1])}" r="${f1(Math.max(2.5,g[2]*.06)*(1-j*.15))}" fill="#fff" opacity="${(.5-j*.11).toFixed(2)}"/>`}}
        break}
      bp=wp(B);Y=.45}
  }
  s+=ballSvg(bp,Y,c);
  if(fd.caught&&t>=fd.t){const g=P3(...wp(fd.pos),.45,c),a=Math.min(1,(t-fd.t)/.35),R0=g[2]*(.15+.6*a);
    if(a<1)s+=`<circle cx="${f1(g[0])}" cy="${f1(g[1])}" r="${f1(R0)}" fill="none" stroke="#ffe680" stroke-width="${f1(3*(1-a)+1)}" opacity="${(1-a).toFixed(2)}"/>`;
  }
  glEnd();return s;
}

