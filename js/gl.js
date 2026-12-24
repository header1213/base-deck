// 3D 경기장(WebGL, 시험판): 장면 함수(js/scene.js)가 기록한 선수·공 위치를 three.js로 그림. 판정·진행·글자(이름표, 그리드, 카드)는 그대로
// 켜기: 설정 '3D 경기장' 또는 주소 뒤 ?gl=1 (끄기 ?gl=0). 켤 때만 js/vendor/three-r159.min.js를 불러옴. 안 되면 자동으로 원래 그림(SVG)
// 좌표: 장면 좌표(X 오른쪽, Z 앞쪽, Y 위) → three (X, Y, −Z)
const GL3={on:false,want:false,rec:null,list:[],mode:'bat',zoom:0,tgt:null,re:null,last:0};
const glNow=()=>GL3.on&&typeof G!=='undefined'&&!!G;
// 카메라: 위치 (x, h, −d), 아래로 a 라디안 숙임, 초점 f(화면 폭 400 기준), H0 = 시선 중심의 화면 높이. S = 말 키(칸)
const GCAM={bat:{h:1.4,d:1.35,a:.36,f:265,H0:146,S:.57},def:{h:4.3,d:1.15,a:.88,f:240,H0:304,S:.68}};
function glCam(c){
  const b=c===CAMS.def?GCAM.def:GCAM.bat;if(b!==GCAM.def||!GL3.zoom||!GL3.tgt)return{...b,cx:200};
  // 확대: 목표 지점을 화면 가운데 쪽으로 당기며 렌즈를 당김(말이 늘어나 보이지 않음)
  const k=1/(1-GL3.zoom),e=GL3.zoom/.48,p=glProj(GL3.tgt[0],GL3.tgt[1],.2,{...b,cx:200}),tx=p[0]+(200-p[0])*.35*e,ty=p[1]+(300-p[1])*.35*e;
  return{...b,f:b.f*k,cx:tx+(200-p[0])*k,H0:ty+(b.H0-p[1])*k}}
const glP3=(X,Z,Y,c)=>glProj(X,Z,Y,glCam(c));
function glProj(X,Z,Y,m){const sn=Math.sin(m.a),cs=Math.cos(m.a),y=Y-m.h,z=Z+m.d,dp=Math.max(.15,cs*z-sn*y);
  return[m.cx+m.f*X/dp,m.H0-m.f*(cs*y+sn*z)/dp,m.f/dp]}
// 장면 기록: glBegin(c) … fig()·ump()·공이 GL3.rec에 쌓임 … glEnd()
function glBegin(c){if(!glNow())return;GL3.rec=[];GL3.mode=c===CAMS.def?'def':'bat';if(GL3.mode==='def')glZoom();else{GL3.zoom=0;GL3.re=null}}
function glEnd(){if(!GL3.rec)return;GL3.list=GL3.rec;GL3.rec=null;GL3.dirty=true;glKick()}
function glZoom(){const now=performance.now(),dt=Math.min(.1,(now-(GL3.zt||now))/1000);GL3.zt=now;const cl=$('fieldsvg').classList,to=cl.contains('closeup')?(cl.contains('lite')?.22:.48):0,d=to-GL3.zoom;
  GL3.zoom=Math.abs(d)<.002?to:GL3.zoom+d*(1-Math.exp(-dt*9));return Math.abs(d)>=.002}

// ── 켜고 끄기
function glSet(v){GL3.want=!!v;try{localStorage.setItem('sbb-gl',v?'1':'0')}catch(e){}
  if(!v){glOff();if(typeof render==='function')render();return}
  if(window.THREE)return glStart();
  const s=document.createElement('script');s.src='js/vendor/three-r159.min.js';s.onload=glStart;s.onerror=()=>{GL3.want=false};document.head.appendChild(s)}
function glOff(){GL3.on=false;GL3.zoom=0;cancelAnimationFrame(GL3.raf);GL3.raf=0;$('stage').classList.remove('gl');if(GL3.r){GL3.r.domElement.remove();GL3.r.dispose();GL3.r=null}}
function glStart(){
  if(!GL3.want||GL3.on)return;
  try{glBuild()}catch(e){console.warn('3D 경기장을 켤 수 없음',e);GL3.want=false;if(GL3.r)glOff();return}
  GL3.on=true;$('stage').classList.add('gl');render()}

// ── 모델: 색을 꼭짓점에 넣어 한 덩어리로 합침(말 하나 = 그리기 2번: 몸 + 외곽선)
const glC=h=>new THREE.Color(h);
function glMerge(parts){ // [[geometry, 색, 위치·회전·크기 함수?]]
  const P=[],N_=[],C=[];
  for(const[g0,col,f]of parts){const o=new THREE.Object3D();if(f)f(o);o.updateMatrix();const g=(g0.index?g0.toNonIndexed():g0.clone()).applyMatrix4(o.matrix),c=glC(col),p=g.attributes.position.array,n=g.attributes.normal.array;
    for(let i=0;i<p.length;i++){P.push(p[i]);N_.push(n[i])}for(let i=0;i<p.length;i+=3)C.push(c.r,c.g,c.b)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N_,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));return g}
function glHull(g,w){const h=g.clone(),p=h.attributes.position,n=h.attributes.normal;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+n.getX(i)*w,p.getY(i)+n.getY(i)*w,p.getZ(i)+n.getZ(i)*w);return h}
const glCap=(a,b,r)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),g=new THREE.CapsuleGeometry(r,A.distanceTo(B),4,10),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize()),m=A.clone().add(B).multiplyScalar(.5);return[g,o=>{o.position.copy(m);o.quaternion.copy(q)}]};
// 높은 시점에서도 얼굴이 보이게 말을 뒤로 젖히는 각도
const GLEAN={bat:.16,def:.36};
// 말(키 1): 받침, 종 모양 몸, 목깃, 머리, 모자. SVG pawn()과 같은 비율. back이면 헬멧만(얼굴 없음)
function glPawnParts(col,role,mode,o={}){
  const T=THREE,rc=role&&RCOL[role],V=(...a)=>new T.Vector2(...a),L=[];
  L.push([new T.LatheGeometry([V(0,0),V(.255,0),V(.27,.02),V(.27,.115),V(.25,.14),V(0,.14)],28),col[1]]);
  L.push([new T.LatheGeometry([V(.262,.132),V(.24,.152),V(0,.152)],28),mode==='ring'&&rc?rc:lighten(col[0],.15)]);
  L.push([new T.LatheGeometry([V(.215,.14),V(.205,.2),V(.18,.33),V(.145,.45),V(.105,.55),V(.085,.61),V(0,.61)],28),col[0]]);
  L.push([new T.SphereGeometry(1,20,12),col[1],m=>{m.position.y=.6;m.scale.set(.13,.038,.13)}]);
  const hd=[new T.SphereGeometry(.17,24,18),o.back?col[1]:PSKIN,m=>{m.position.y=.77}];L.push(hd);
  L.push([new T.SphereGeometry(.181,24,12,0,Math.PI*2,0,Math.PI*.5),col[1],m=>{m.position.y=.785}]);
  if(!o.back)L.push([new T.SphereGeometry(1,24,10),col[1],m=>{m.position.set(0,.812,.04);m.scale.set(.186,.02,.185);m.rotation.x=-.12}],[new T.SphereGeometry(.018,8,6),col[0],m=>{m.position.y=.967}]);
  if(!o.back)for(const g of[-1,1])L.push([new T.SphereGeometry(.03,10,8),PINK,m=>{m.position.set(g*.062,.74,.155);m.scale.z=.5},1],[new T.SphereGeometry(1,10,8),'#f29a94',m=>{m.position.set(g*.105,.695,.128);m.scale.set(.034,.02,.012);m.rotation.y=g*.6},1]);
  if(o.glove)L.push([new T.SphereGeometry(1,14,10),'#a8652f',m=>{m.position.set(.2,.4,.1);m.scale.set(.085,.1,.055);m.rotation.y=.5}]);
  if(mode==='chest'&&rc)L.push([new T.CylinderGeometry(.075,.075,.03,20),rc,m=>{m.position.set(0,.4,.155);m.rotation.x=Math.PI/2-.25}]);
  if(mode==='hat'&&rc){
    if(role==='jet')for(const g of[-1,1])L.push([new T.ConeGeometry(.055,.24,8),'#ffffff',m=>{m.position.set(g*.22,.93,-.02);m.rotation.z=-g*.75;m.scale.z=.4}]);
    if(role==='cannon')L.push([new T.CylinderGeometry(.05,.06,.24,14),'#3b4252',m=>{m.position.set(.05,1.03,0);m.rotation.z=-.45}]);
    if(role==='drill')L.push([new T.ConeGeometry(.08,.26,14),rc,m=>{m.position.y=1.08}]);
    if(role==='laser'&&!o.back)L.push([new T.BoxGeometry(.27,.075,.05),'#2a303c',m=>{m.position.set(0,.865,.15)}],...[-1,1].map(g=>[new T.BoxGeometry(.09,.05,.03),rc,m=>{m.position.set(g*.065,.865,.172)}]))}
  if(o.ump!=null){const S='#2b303b',c=o.ump,pts=c==='safe'?[[[-.1,.52,0],[-.42,.54,.05]],[[.1,.52,0],[.42,.54,.05]]]:c==='out'?[[[-.12,.5,0],[-.22,.24,.05]],[[.1,.52,.02],[.27,.95,.12]]]:[[[-.12,.5,0],[-.22,.24,.05]],[[.12,.5,0],[.22,.24,.05]]];
    for(const[a,b]of pts){const[g,f]=glCap(a,b,.045);L.push([g,S,f],[new T.SphereGeometry(.058,12,8),PSKIN,m=>m.position.set(...b)])}
    for(const y of[.69,.735])L.push([new T.TorusGeometry(.172,.008,6,20,Math.PI*.7),'#15181f',m=>{m.position.y=y;m.rotation.set(Math.PI/2,0,-Math.PI*.35+Math.PI/2-Math.PI/2+Math.PI*.5-Math.PI*.35+.55)}])}
  return L}
const glPool={};
function glPawn(key,make,n,ghost){
  let p=glPool[key];if(!p){const L=make();p=glPool[key]={geo:glMerge(L),hull:glHull(glMerge(L.filter(q=>!q[3])),.014),all:[]}}
  if(!p.all[n]){const g=new THREE.Group(),M=GL3.mat,a=new THREE.Mesh(p.geo,ghost?M.ghost:M.body);a.castShadow=!ghost;g.add(a);if(!ghost)g.add(new THREE.Mesh(p.hull,M.line));g.rotation.order='YXZ';GL3.world.add(g);p.all[n]=g}
  return p.all[n]}

// ── 구장(한 번만 만듦, 테마가 바뀌면 다시)
function glRibbon(pts,y0,y1,out0,out1,col){ // 담장·관중석 띠: 길 pts를 따라, 아래(y0, 바깥 out0) → 위(y1, 바깥 out1)
  const P=[];const q=(p,o,y)=>[p[0]+p[2]*o,y,-(p[1]+p[3]*o)];
  for(let i=0;i<pts.length-1;i++){const a=q(pts[i],out0,y0),b=q(pts[i+1],out0,y0),c=q(pts[i+1],out1,y1),d=q(pts[i],out1,y1);P.push(...a,...b,...c,...a,...c,...d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:col,roughness:.85,side:THREE.DoubleSide}));m.receiveShadow=true;return m}
function glTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function glField(){
  const T=THREE,W=new T.Group(),dark=GL3.theme==='dark',std=(col,o={})=>new T.MeshStandardMaterial({color:col,roughness:.92,...o}),add=(g,m,f)=>{const x=new T.Mesh(g,m);if(f)f(x);W.add(x);return x};
  // 바깥 땅과 홈 주변 흙
  add(new T.CircleGeometry(30,48),std('#2c6b3b'),m=>{m.rotation.x=-Math.PI/2;m.position.y=-.05;m.receiveShadow=true});
  add(new T.CylinderGeometry(1.06,1.06,.04,64),std('#bb8752'),m=>{m.position.y=-.023;m.receiveShadow=true});
  // 육각 타일
  const cells=[];for(let q=0;q<=FS;q++)for(let r=0;r<=FS;r++)cells.push([q,r]);
  const hx=new T.CylinderGeometry(.268,.2887,.05,6);hx.rotateY(Math.PI/6);const im=new T.InstancedMesh(hx,std('#fff'),cells.length),M=new T.Matrix4();
  cells.forEach((p,i)=>{const[x,z]=wp(p),dirt=hd(p,BASES[0])<=5,s=(p[0]-p[1]+20)%2;M.makeTranslation(x,-.025,-z);im.setMatrixAt(i,M);im.setColorAt(i,glC(dirt?(s?'#cc9861':'#bf8a54'):(s?'#4fa35c':'#419350')))});
  im.receiveShadow=true;W.add(im);
  // 흰 선: 파울 라인, 베이스 사이 길, 타석
  const chalk=new T.MeshBasicMaterial({color:'#f7f9f4',transparent:true,opacity:.92}),faint=new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.28});
  const seg=(a,b,w,m)=>add(new T.PlaneGeometry(w,Math.hypot(b[0]-a[0],b[1]-a[1])),m,x=>{x.rotation.set(-Math.PI/2,0,-Math.atan2(b[0]-a[0],b[1]-a[1]));x.position.set((a[0]+b[0])/2,.006,-(a[1]+b[1])/2)});
  const H=wp(BASES[0]);for(const e of[[0,0],[FS,FS]]){const E=wp(e);seg(H,[E[0]+Math.sign(E[0])*.4,E[1]+.23],.035,chalk)}
  for(let i=0;i<4;i++)seg(wp(BASES[i]),wp(BASES[(i+1)%4]),.03,faint);
  for(const g of[-1,1]){const x0=g*.2,x1=g*.42,y0=-.26,y1=.24;for(const[a,b]of[[[x0,y0],[x0,y1]],[[x1,y0],[x1,y1]],[[x0,y0],[x1,y0]],[[x0,y1],[x1,y1]]])seg([H[0]+a[0],H[1]+a[1]],[H[0]+b[0],H[1]+b[1]],.018,chalk)}
  // 마운드, 투수판, 베이스, 홈플레이트
  const m=wp(FIELD.P[2]);add(new T.SphereGeometry(1,40,16),std('#cf9d68'),x=>{x.position.set(m[0],-.02,-m[1]);x.scale.set(.42,.09,.42);x.receiveShadow=true});
  add(new T.BoxGeometry(.15,.02,.045),std('#fff'),x=>x.position.set(m[0],.073,-m[1]-.0));
  BASES.forEach((b,i)=>{if(!i)return;const[X,Z]=wp(b);add(new T.BoxGeometry(.19,.045,.19),std('#fff',{roughness:.6}),x=>{x.position.set(X,.02,-Z);x.rotation.y=Math.PI/4;x.castShadow=x.receiveShadow=true})});
  {const s=new T.Shape([[-.11,.07],[.11,.07],[.11,-.03],[0,-.12],[-.11,-.03]].map(p=>new T.Vector2(...p)));add(new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false}),std('#fff'),x=>{x.rotation.x=-Math.PI/2;x.position.set(H[0],.002,-H[1])})}
  // 담장 길: 외야는 SVG와 같은 자리, 양옆 파울 지역까지 이어 붙임. [X, Z, 바깥 방향]
  const wl=[],wr=[];for(let r=-.5;r<=5.31;r+=.581)wl.push([.866*r-4.58,2.933+.5*r]);for(let q=.271;q<=5.5;q+=.581)wr.push([.866*(q+5)-4.08,5.433-.5*q]);
  const raw=[[-3.5,-1.6],[-4.3,-.5],[-4.85,.7],[-5.1,1.8],...wl,...wr,[5.1,1.8],[4.85,.7],[4.3,-.5],[3.5,-1.6]];
  // 모서리를 부드럽게 잘게 나눔
  const cv=new T.CatmullRomCurve3(raw.map(p=>new T.Vector3(p[0],0,p[1])),false,'centripetal'),N1=90,path=[];
  for(let i=0;i<=N1;i++){const p=cv.getPointAt(i/N1),t=cv.getTangentAt(i/N1);path.push([p.x,p.z,-t.z,t.x])}
  const WH=.42;W.add(glRibbon(path,-.05,WH,0,0,'#155a37'),glRibbon(path,WH+.002,WH+.002,-.012,.07,'#f5c518'),glRibbon(path,WH-.035,WH+.002,-.012,-.012,'#f5c518'));
  // 관중석 계단과 관중
  const R=7,ss=.3,sh=.2,seats=dark?['#24324a','#1d2a40']:['#7f92b4','#7186ab'];
  for(let k=0;k<R;k++)W.add(glRibbon(path,WH+k*sh-(k?0:.3),WH+(k+1)*sh,.1+k*ss,.1+k*ss,seats[0]),glRibbon(path,WH+(k+1)*sh,WH+(k+1)*sh,.1+k*ss,.1+(k+1)*ss,seats[1]));
  W.add(glRibbon(path,WH+R*sh-.05,WH+R*sh+.26,.1+R*ss,.1+R*ss,dark?'#16325f':'#074CA1'));
  const fans=[],FC=['#d64550','#f2e6c4','#4f82d6','#ffffff','#e9a23b','#2f9e6a','#c94f4f','#8fb4ec'];let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647; // 그림 전용 난수(판정과 무관)
  for(let k=0;k<R;k++){let acc=0;const o=.1+(k+.55)*ss,at=p=>[p[0]+p[2]*o,p[1]+p[3]*o];for(let i=0;i<path.length-1;i++){const a=at(path[i]),b=at(path[i+1]),D=Math.hypot(b[0]-a[0],b[1]-a[1]);let s=acc;for(;s<D;s+=.15){if(rn()<.16)continue;const f=s/D,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;fans.push([x+(rn()-.5)*.05,WH+(k+1)*sh,-z,rn()*6.28,FC[rn()*FC.length|0],rn()<.5?PSKIN:'#d9a577'])}acc=s-D}}
  const fb=new T.InstancedMesh(new T.CylinderGeometry(.035,.062,.13,7),std('#fff'),fans.length),fh=new T.InstancedMesh(new T.SphereGeometry(.043,7,5),std('#fff'),fans.length);
  fans.forEach((q,i)=>{fb.setColorAt(i,glC(q[4]));fh.setColorAt(i,glC(q[5]))});W.add(fb,fh);GL3.fans={fans,fb,fh};
  // 중앙 담장 간판
  {const tx=glTex(1024,128,(c,w,h)=>{c.fillStyle='#0b3f86';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.font='700 92px GmarketSans, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('BASEDECK',w/2,h/2+6)});
    for(const g of[-1,1]){const i=Math.round(N1/2+g*11),a=path[i];add(new T.PlaneGeometry(1.9,.24),new T.MeshStandardMaterial({map:tx,roughness:.8}),x=>{x.position.set(a[0]-a[2]*.02,.2,-(a[1]-a[3]*.02));x.rotation.y=Math.atan2(-a[2],a[3])})}}
  // 조명탑
  const glow=glTex(128,128,(c)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,250,222,1)');g.addColorStop(.25,'rgba(255,248,210,.45)');g.addColorStop(1,'rgba(255,248,210,0)');c.fillStyle=g;c.fillRect(0,0,128,128)});
  for(const f of[.17,.37,.63,.83]){const a=path[Math.round(f*N1)],x=a[0]+a[2]*2.7,z=-(a[1]+a[3]*2.7);
    add(new T.CylinderGeometry(.05,.08,3.7,8),std('#5d6b80'),p=>p.position.set(x,1.6,z));
    const hd_=new T.Group();hd_.position.set(x,3.5,z);const pn=new T.Mesh(new T.BoxGeometry(1.05,.5,.08),std('#3a475c'));hd_.add(pn);
    for(let i=0;i<5;i++)for(let j=0;j<2;j++){const b=new T.Mesh(new T.CircleGeometry(.082,14),new T.MeshBasicMaterial({color:dark?'#fff8d8':'#fffdf0'}));b.position.set(-.4+i*.2,-.11+j*.22,.045);hd_.add(b)}
    hd_.lookAt(0,.2,-1.5);W.add(hd_);
    const sp=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:dark?.85:.3}));sp.scale.setScalar(dark?3:2);sp.position.set(x*.985,3.5,z*.985);W.add(sp)}
  return W}
function glSky(dark){return glTex(512,1024,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h*.5);if(dark){g.addColorStop(0,'#070f24');g.addColorStop(1,'#27456e')}else{g.addColorStop(0,'#3f97ee');g.addColorStop(1,'#cfeaff')}c.fillStyle=g;c.fillRect(0,0,w,h);
  let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  if(dark){for(let i=0;i<120;i++){c.fillStyle=`rgba(255,255,255,${(.25+r()*.6).toFixed(2)})`;c.fillRect(r()*w,r()*h*.35,1.6,1.6)}}
  else for(const[x,y,k]of[[90,95,1],[330,60,.8],[430,150,1.1],[210,170,.7]]){c.fillStyle='rgba(255,255,255,.8)';for(const[a,b,q]of[[0,0,26],[28,-10,30],[58,2,24],[30,8,26]]){c.beginPath();c.ellipse(x+a*k,y+b*k,q*k*1.25,q*k*.7,0,0,7);c.fill()}}})}

function glBuild(){
  const T=THREE,R=GL3.r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.autoClear=false;
  const cv=R.domElement;cv.id='glcv';cv.setAttribute('aria-hidden','true');$('stage').insertBefore(cv,$('fieldsvg'));
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();GL3.want=false;glOff();if(G)render()});
  GL3.mat={body:new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:0}),ghost:new T.MeshStandardMaterial({vertexColors:true,roughness:.5,transparent:true,opacity:.42,depthWrite:false}),line:new T.MeshBasicMaterial({color:'#0d1626',side:T.BackSide})};
  for(const k in glPool)delete glPool[k];
  GL3.cam=new T.PerspectiveCamera();GL3.cam.rotation.order='YXZ';glTheme();
}
function glTheme(){
  const T=THREE,dark=GL3.theme=THEME(),dk=dark==='dark',S=GL3.scene=new T.Scene();for(const k in glPool)delete glPool[k];
  S.background=glSky(dk);S.add(new T.HemisphereLight(dk?'#8fb0ea':'#eaf5ff',dk?'#1c3324':'#8a8f5a',dk?1.15:1.75));
  const L=new T.DirectionalLight(dk?'#dfe9ff':'#fff3da',dk?2.1:2.7);L.position.set(-4.5,8.5,-.5);L.target.position.set(0,0,-2.2);L.castShadow=true;L.shadow.mapSize.set(2048,2048);L.shadow.bias=-.0006;L.shadow.normalBias=.012;Object.assign(L.shadow.camera,{left:-6,right:6,top:5.5,bottom:-5.5,near:1,far:20});S.add(L,L.target);
  const F2=new T.DirectionalLight('#ffffff',dk?1.15:.9);F2.position.set(1.5,3,7);S.add(F2);
  S.add(glField());GL3.world=new T.Group();S.add(GL3.world);
  // 공과 꼬리, 땅의 점선, 낙구 지점 고리
  const ball=GL3.ball=new T.Mesh(new T.SphereGeometry(.062,20,14),new T.MeshStandardMaterial({color:'#fff',roughness:.5,emissive:'#fff',emissiveIntensity:.25}));ball.castShadow=true;ball.add(new T.Mesh(new T.SphereGeometry(.076,20,14),new T.MeshBasicMaterial({color:'#e23b2e',side:T.BackSide})));S.add(ball);
  GL3.trail=Array.from({length:12},(_,i)=>{const m=new T.Mesh(new T.SphereGeometry(.055*(1-i*.06),10,8),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.42*(1-i/12),depthWrite:false}));S.add(m);return m});GL3.hist=[];
  const dg=new T.PlaneGeometry(.035,.09);dg.rotateX(-Math.PI/2);GL3.dash=new T.InstancedMesh(dg,new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.75,depthWrite:false}),260);GL3.dash.frustumCulled=false;S.add(GL3.dash);
  GL3.ring=new T.Mesh(new T.RingGeometry(.3,.35,40),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.85,depthWrite:false,side:T.DoubleSide}));GL3.ring.rotation.x=-Math.PI/2;S.add(GL3.ring);
  // 타자(가까운 등 쪽): 화면 좌표 그대로 쓰는 별도 장면
  const B=GL3.bs=new T.Scene();B.add(new T.HemisphereLight(dk?'#9db9ec':'#eef6ff',dk?'#33415c':'#b39b78',dk?1.4:1.8));const l2=new T.DirectionalLight(dk?'#dfe9ff':'#fff3da',dk?2:2.6);l2.position.set(-300,700,500);B.add(l2);GL3.oc=new T.OrthographicCamera(0,1,0,1,-3000,3000);GL3.bt={}}

// 타석의 타자: 등을 보이고 배트를 세움. 스윙하면 배트가 몸을 돌아 나감
function glBatter(q){
  const T=THREE,key=q.col[0]+q.role+q.mode;let b=GL3.bt[key];
  if(!b){b=GL3.bt[key]=new T.Group();const M=GL3.mat,mk=(L,p)=>{const g=glMerge(L);p.add(new T.Mesh(g,M.body),new T.Mesh(glHull(g,.011),M.line))};
    const bd=new T.Group();bd.rotation.y=Math.PI;mk(glPawnParts(q.col,q.role,q.mode,{back:true}),bd);b.add(bd);
    const ax=b.ax=new T.Group();b.add(ax);const HX=.27,HY=.62,HZ=-.1,V=(...a)=>new T.Vector2(...a);
    const arms=[];for(const s of[[-.02,.53,-.1],[.11,.52,.02]]){const[g,f]=glCap(s,[HX-.02,HY,HZ],.047);arms.push([g,q.col[0],f])}
    arms.push([new T.SphereGeometry(.055,14,10),'#f4f5f7',m=>m.position.set(HX,HY-.03,HZ)],[new T.SphereGeometry(.055,14,10),'#f4f5f7',m=>m.position.set(HX-.02,HY+.05,HZ)]);mk(arms,ax);
    const bat=b.bat=new T.Group();bat.position.set(HX,HY-.05,HZ);mk([[new T.LatheGeometry([V(0,-.05),V(.034,-.045),V(.034,-.03),V(.018,-.02),V(.02,.3),V(.04,.5),V(.045,.68),V(.036,.74),V(0,.76)],18),'#cf9a5c']],bat);ax.add(bat);
    const sh=new T.Mesh(new T.CircleGeometry(.36,32),new T.MeshBasicMaterial({color:'#000',transparent:true,opacity:.28,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.002;sh.renderOrder=-1;b.add(sh);GL3.bs.add(b)}
  for(const k in GL3.bt)GL3.bt[k].visible=GL3.bt[k]===b;
  const t=(performance.now()-(GL3.sw||-1e9))/420,e=t<1?t*t*(3-2*t):t<2.4?1:t<3.2?1-(t-2.4)/.8:0,w=Math.sin(performance.now()/420)*.035*(1-e);
  const x=q.R?16:384,S=300;b.position.set(x,-632,0);b.scale.set(q.R?S:-S,S,S);b.rotation.set(.3,0,0);
  const u=Math.min(1,e/.35),v=Math.max(0,(e-.35)/.65);b.ax.rotation.y=-.55*u+2.3*v;b.bat.rotation.set(.12*(1-u),0,(.3+w)*(1-u)-1.62*u)}

// 기록 → 물체
function glSync(){
  const cnt={},now=performance.now()/1000;GL3.live=[];let ball=null,nd=0,ring=null,bat=null;const o=GL3.o=GL3.o||new THREE.Object3D(),md=wp(FIELD.P[2]);
  for(const q of GL3.list){
    if(q.t==='p'||q.t==='u'){const gh=q.op<1,key=(q.t==='u'?'u'+(q.call||''):q.col[0]+(q.role||'')+(q.mode||'')+(q.glove?'g':''))+(gh?'o':''),n=cnt[key]=(cnt[key]||0)+1,
      g=glPawn(key,()=>q.t==='u'?glPawnParts(['#2b303b','#15181f'],null,null,{ump:q.call||''}):glPawnParts(q.col,q.role,q.mode,{glove:q.glove}),n-1,gh);
      g.visible=true;const S=GCAM[GL3.mode].S*(gh?.75+.25*q.op:1),dm=Math.hypot(q.X-md[0],q.Z-md[1]),gy=dm<.4?.07*Math.sqrt(Math.max(0,1-dm*dm/.176)):0;
      // 달리는 말은 가는 쪽으로 몸을 돌림(얼굴이 보일 만큼만)
      const p=g.userData,dx=q.X-(p.X==null?q.X:p.X),dz=q.Z-(p.Z==null?q.Z:p.Z);let to=0;if(q.run!=null&&Math.hypot(dx,dz)<.5){to=Math.hypot(dx,dz)>.002?Math.max(-1.1,Math.min(1.1,Math.atan2(dx,-dz))):p.yaw||0}
      p.yaw=(p.yaw||0)+(to-(p.yaw||0))*.25;p.X=q.X;p.Z=q.Z;p.S=S;p.ph=q.X*3+q.Z*5;p.idle=q.run==null&&q.wind==null;
      const hop=q.run!=null?Math.abs(Math.sin(q.run))*.16:q.wind!=null&&q.wind<1?Math.abs(Math.sin(q.wind*Math.PI*2))*.12:0;
      g.position.set(q.X,gy+hop*S,-q.Z);g.rotation.set(-GLEAN[GL3.mode]+(q.run!=null?.14:q.wind!=null?-.16*q.wind:0),p.yaw,q.run!=null?-Math.sin(q.run)*.13:0);g.scale.setScalar(S);GL3.live.push(g)}
    else if(q.t==='b')ball=q;else if(q.t==='ring')ring=q;else if(q.t==='bt')bat=q;
    else if(q.t==='l')for(let i=0;i+1<q.pts.length;i++){const a=q.pts[i],b=q.pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s=.05;s<L&&nd<260;s+=.16){const f=s/L;o.position.set(a[0]+(b[0]-a[0])*f,.014,-(a[1]+(b[1]-a[1])*f));o.rotation.y=Math.atan2(b[0]-a[0],-(b[1]-a[1]));o.scale.setScalar(1);o.updateMatrix();GL3.dash.setMatrixAt(nd++,o.matrix)}}
  }
  for(const k in glPool)glPool[k].all.forEach((g,i)=>{if(i>=(cnt[k]||0)){g.visible=false;g.userData={}}});
  GL3.dash.count=nd;GL3.dash.instanceMatrix.needsUpdate=true;
  GL3.ring.visible=!!ring;if(ring)GL3.ring.position.set(ring.X,.012,-ring.Z);
  GL3.ball.visible=!!ball;const h=GL3.hist;if(ball){const p=[ball.X,ball.Y+.05,-ball.Z],l=h[0];if(l&&Math.hypot(p[0]-l[0],p[1]-l[1],p[2]-l[2])>1.6)h.length=0;h.unshift(p);h.length=Math.min(h.length,13);GL3.ball.position.set(...p)}else h.length=0;
  GL3.trail.forEach((m,i)=>{const p=h[i+1],a=h[0];m.visible=!!p&&Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2])>.05;if(p)m.position.set(...p)});
  GL3.batq=bat;GL3.dirty=false}
// 관중: 줄마다 어긋나게 들썩임(타구가 나오면 크게)
function glFans(t){const F=GL3.fans,o=GL3.o,hi=GL3.mode==='def'?.075:.018,sp=GL3.mode==='def'?7:2.2;F.fans.forEach((q,i)=>{const y=q[1]+Math.max(0,Math.sin(t*sp+q[3]))*hi;o.rotation.set(0,0,0);o.scale.setScalar(1);o.position.set(q[0],y+.065,q[2]);o.updateMatrix();F.fb.setMatrixAt(i,o.matrix);o.position.y=y+.165;o.updateMatrix();F.fh.setMatrixAt(i,o.matrix)});F.fb.instanceMatrix.needsUpdate=F.fh.instanceMatrix.needsUpdate=true}
function glKick(){if(!GL3.raf)GL3.raf=requestAnimationFrame(glLoop)}
function glLoop(now){
  GL3.raf=0;if(!glNow()||!GL3.r)return;GL3.raf=requestAnimationFrame(glLoop);
  // 가만히 있는 장면은 30프레임으로 아낌
  if(!GL3.dirty&&now-GL3.last<32)return;
  // 느린 기기: 움직이는 장면이 계속 25프레임 아래면 해상도 → 그림자 순으로 낮춤
  if(GL3.dirty&&now-GL3.last<400){GL3.slow=now-GL3.last>40?(GL3.slow||0)+1:Math.max(0,(GL3.slow||0)-1);if(GL3.slow>45&&(GL3.q||0)<2){GL3.q=(GL3.q||0)+1;GL3.slow=0;if(GL3.q===1){GL3.r.setPixelRatio(1);GL3.w=0}else{GL3.r.shadowMap.enabled=false;GL3.scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})}}}
  GL3.last=now;
  try{glDraw(now)}catch(e){console.error(e);GL3.want=false;glOff();render()}}
function glDraw(now){
  if(GL3.theme!==THEME())glTheme();
  if(GL3.mode==='def'&&GL3.re&&glZoom())GL3.re();
  if(GL3.dirty||!GL3.o)glSync();
  const R=GL3.r,st=$('stage'),w=st.clientWidth,h=st.clientHeight;if(!w||!h)return;
  if(GL3.w!==w||GL3.h!==h){GL3.w=w;GL3.h=h;R.setSize(w,h,false)}
  const t=now/1000;for(const g of GL3.live)if(g.userData.idle){const S=g.userData.S,b=Math.sin(t*2.4+g.userData.ph)*.014;g.scale.set(S*(1-b*.6),S*(1+b),S*(1-b*.6))}
  if(!reduced()||!GL3.fanOnce){glFans(t);GL3.fanOnce=1}
  // 투영: SVG viewBox(0 -100 400 700, slice)와 같은 창으로 맞춰 이름표·그리드와 어긋나지 않게
  const s=Math.max(w/400,h/700),x0=200-w/s/2,x1=200+w/s/2,y0=250-h/s/2,y1=250+h/s/2,m=glCam(CAMS[GL3.mode]),n=.1,k=n/m.f,C=GL3.cam;
  C.position.set(0,m.h,m.d);C.rotation.set(-m.a,0,0);C.updateMatrixWorld();C.projectionMatrix.makePerspective((x0-m.cx)*k,(x1-m.cx)*k,(m.H0-y0)*k,(m.H0-y1)*k,n,60);C.projectionMatrixInverse.copy(C.projectionMatrix).invert();
  R.clear();R.render(GL3.scene,C);
  if(GL3.mode==='bat'&&GL3.batq){glBatter(GL3.batq);const O=GL3.oc;O.left=x0;O.right=x1;O.top=-y0;O.bottom=-y1;O.updateProjectionMatrix();R.clearDepth();R.render(GL3.bs,O)}}
// 처음 켜기(주소 ?gl=1 / ?gl=0 또는 저장된 설정). main.js가 첫 화면을 그린 뒤
function glInit(){let v=null;try{const u=new URLSearchParams(location.search).get('gl');v=u!=null?u:localStorage.getItem('sbb-gl')}catch(e){}if(v==='1')glSet(true);else if(v==='0')try{localStorage.setItem('sbb-gl','0')}catch(e){}}
