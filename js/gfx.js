// WebGL 2D 그리기 엔진. 화면의 모든 것(판·글자·카드·선수)은 네모 하나하나로 그려짐
// - 둥근 판·테두리·그라데이션·그림자: 셰이더가 거리 계산으로 그림(어떤 크기에서도 또렷함)
// - 글자·카드·선수 그림: 캔버스 2D로 한 번 그려 큰 텍스처(아틀라스)에 모아 두고 다시 씀(sprite)
// 좌표 단위는 '화면 폭 390' 기준 단위. 실제 픽셀로는 gx.S(단위당 px)배
const gx=(()=>{
  let gl=null,cv=null,prog,buf,ibuf,loc={},W=0,H=0,cur=null,n=0,flushes=0,quads=0;
  const F=24,MAXQ=1500,V=new Float32Array(MAXQ*4*F),PAGE=2048;
  const VS=`attribute vec2 a_p;attribute vec2 a_uv;attribute vec4 a_c1;attribute vec4 a_c2;attribute vec4 a_box;attribute vec4 a_bc;attribute vec4 a_m;uniform vec2 u_r;varying vec2 uv;varying vec4 c1,c2,box,bc,m;
  void main(){uv=a_uv;c1=a_c1;c2=a_c2;box=a_box;bc=a_bc;m=a_m;gl_Position=vec4(a_p.x/u_r.x*2.-1.,1.-a_p.y/u_r.y*2.,0.,1.);}`;
  // m: x=종류(0 텍스처, 1 둥근 판), y=그림자 번짐, z=1픽셀 크기, w=더하기 합성
  const FS_=`precision highp float;varying vec2 uv;varying vec4 c1,c2,box,bc,m;uniform sampler2D u_t;
  void main(){vec4 o;
    if(m.x<.5){vec4 t=texture2D(u_t,uv);o=vec4(t.rgb*c1.rgb,t.a)*c1.a;}
    else{vec2 q=abs(uv)-box.xy+box.z;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-box.z;
      vec4 c=mix(c1,c2,clamp(uv.y/box.y*.5+.5,0.,1.));
      float a=m.y>0.?1.-smoothstep(-m.y,m.y,d):clamp(.5-d/m.z,0.,1.);
      if(box.w>0.){float b=clamp((d+box.w)/m.z+.5,0.,1.);c=mix(c,bc,b*step(.001,bc.a+0.)*1.);}
      o=vec4(c.rgb*c.a,c.a)*a;}
    o.a*=1.-m.w;gl_FragColor=o;}`;
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x};
  // 텍스처 쪽(아틀라스): 선반 쌓기. 가득 차면 다음 프레임 시작에 모두 비우고 다시 채움
  let pages=[],cache=new Map(),wipe=false,big=new Map();
  const sc=document.createElement('canvas'),sx=sc.getContext('2d',{willReadFrequently:true}),mx=document.createElement('canvas').getContext('2d'); // mx: 글자 폭 재기 전용
  function newTex(w,h,src){const t=gl.createTexture();flush();gl.bindTexture(gl.TEXTURE_2D,t);cur=null;gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    if(src)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
  function put(w,h){ // 픽셀 크기 w×h 자리
    for(const p of pages){for(const s of p.sh)if(h<=s.h&&h>s.h*.6&&s.x+w<=PAGE){const r={p,x:s.x,y:s.y};s.x+=w;return r}
      if(p.y+h<=PAGE&&w<=PAGE){p.sh.push({y:p.y,h,x:w});const r={p,x:0,y:p.y};p.y+=h;return r}}
    if(pages.length>=6)wipe=true;const p={t:newTex(PAGE,PAGE),sh:[],y:0};pages.push(p);return put(w,h)}
  function clearAll(){for(const p of pages)gl.deleteTexture(p.t);for(const b of big.values())gl.deleteTexture(b.t);pages=[];cache.clear();big.clear();cur=null;wipe=false}
  function flush(){if(!n)return;gl.bufferData(gl.ARRAY_BUFFER,V.subarray(0,n*4*F),gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,n*6,gl.UNSIGNED_SHORT,0);n=0;flushes++}
  // ── 변환(위치·크기·회전·기울임)과 투명도, 자르기
  let M=[1,0,0,1,0,0],A=1,clip=null;const st=[];
  const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
  const setClip=c=>{flush();clip=c;if(!c)gl.disable(gl.SCISSOR_TEST);else{gl.enable(gl.SCISSOR_TEST);gl.scissor(c[0],H-c[3],Math.max(0,c[2]-c[0]),Math.max(0,c[3]-c[1]))}};
  const CC={};function col(s){let c=CC[s];if(c)return c;
    if(!s)c=[0,0,0,0];else if(s[0]==='#'){let h=s.slice(1);if(h.length===3)h=[...h].map(x=>x+x).join('');const v=i=>parseInt(h.substr(i,2),16)/255;c=[v(0),v(2),v(4),h.length>6?v(6):1]}else{const m=s.match(/[\d.]+/g).map(Number);c=[m[0]/255,m[1]/255,m[2]/255,m[3]==null?1:m[3]]}return CC[s]=c}
  function push(x0,y0,x1,y1,u0,v0,u1,v1,c1,c2,b0,b1,b2,b3,bc,m0,m1,m2,m3){
    if(n>=MAXQ)flush();let o=n*4*F;n++;quads++;
    for(let i=0;i<4;i++){const x=i&1?x1:x0,y=i&2?y1:y0;V[o++]=M[0]*x+M[2]*y+M[4];V[o++]=M[1]*x+M[3]*y+M[5];V[o++]=i&1?u1:u0;V[o++]=i&2?v1:v0;
      V[o++]=c1[0];V[o++]=c1[1];V[o++]=c1[2];V[o++]=c1[3]*A;V[o++]=c2[0];V[o++]=c2[1];V[o++]=c2[2];V[o++]=c2[3]*A;V[o++]=b0;V[o++]=b1;V[o++]=b2;V[o++]=b3;V[o++]=bc[0];V[o++]=bc[1];V[o++]=bc[2];V[o++]=bc[3]*A;V[o++]=m0;V[o++]=m1;V[o++]=m2;V[o++]=m3}}
  const WHITE=[1,1,1,1],NONE=[0,0,0,0],scale=()=>Math.hypot(M[0],M[1]);
  const T={
    S:1,dpr:1,t:0,dt:0,F:{d:'Isamanru',h:'GMarketSans',b:'"Noto Sans KR"'},
    init(canvas){cv=canvas;gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})||cv.getContext('webgl',{alpha:false,antialias:false});if(!gl)return false;T.setup();return true},
    setup(){prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS_));gl.linkProgram(prog);gl.useProgram(prog);
      buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);ibuf=gl.createBuffer();const I=new Uint16Array(MAXQ*6);for(let i=0;i<MAXQ;i++)I.set([i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2],i*6);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibuf);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);
      let o=0;for(const[k,s]of[['a_p',2],['a_uv',2],['a_c1',4],['a_c2',4],['a_box',4],['a_bc',4],['a_m',4]]){const l=gl.getAttribLocation(prog,k);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,F*4,o*4)}o+=s}
      loc.r=gl.getUniformLocation(prog,'u_r');gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);pages=[];cache=new Map();big=new Map();cur=null;n=0},
    // px: 브라우저가 알려 준 캔버스의 실제 픽셀 수(있으면 그대로 써서 1픽셀도 늘어나지 않게)
    resize(w,h,dpr,px){W=cv.width=px?px[0]:Math.round(w*dpr);H=cv.height=px?px[1]:Math.round(h*dpr);T.dpr=W/w},
    begin(S,bg){if(wipe)clearAll();fr++;quads=flushes=0;T.S=S;gl.viewport(0,0,W,H);gl.uniform2f(loc.r,W,H);M=[S*T.dpr,0,0,S*T.dpr,0,0];A=1;st.length=0;setClip(null);const c=col(bg||'#0b1730');gl.clearColor(c[0],c[1],c[2],1);gl.clear(gl.COLOR_BUFFER_BIT);budget=9},
    end(){flush();T.stat={quads,flushes,pages:pages.length,cache:cache.size}},
    reset(){wipe=true},clearAll,
    save(){st.push([M,A,clip])},restore(){const s=st.pop();M=s[0];A=s[1];if(clip!==s[2])setClip(s[2])},
    move(x,y){M=mul(M,[1,0,0,1,x,y])},zoom(x,y=x){M=mul(M,[x,0,0,y,0,0])},rot(a){const c=Math.cos(a),s=Math.sin(a);M=mul(M,[c,s,-s,c,0,0])},skew(a){M=mul(M,[1,0,-Math.tan(a),1,0,0])},fade(a){A*=a},
    // (x,y)를 중심으로 묶어 그리기
    at(x,y,o,f){T.save();T.move(x,y);if(o.r)T.rot(o.r);if(o.s!=null||o.sx!=null)T.zoom(o.sx!=null?o.sx:o.s,o.sy!=null?o.sy:o.s!=null?o.s:1);if(o.k)T.skew(o.k);if(o.a!=null)T.fade(o.a);f();T.restore()},
    clip(x,y,w,h){const p=[M[0]*x+M[2]*y+M[4],M[1]*x+M[3]*y+M[5]],q=[M[0]*(x+w)+M[2]*(y+h)+M[4],M[1]*(x+w)+M[3]*(y+h)+M[5]];let c=[Math.floor(Math.min(p[0],q[0])),Math.floor(Math.min(p[1],q[1])),Math.ceil(Math.max(p[0],q[0])),Math.ceil(Math.max(p[1],q[1]))];
      if(clip)c=[Math.max(c[0],clip[0]),Math.max(c[1],clip[1]),Math.min(c[2],clip[2]),Math.min(c[3],clip[3])];setClip(c)},
    get M(){return M},get A(){return A},get clipR(){return clip},scale,
    // 화면 밖이면 그리지 않아도 되는지(단위 좌표)
    seen(x,y,w,h){const x0=M[0]*x+M[4],y0=M[3]*y+M[5],x1=x0+M[0]*w,y1=y0+M[3]*h,c=clip||[0,0,W,H];return x1>c[0]&&x0<c[2]&&y1>c[1]&&y0<c[3]},
    // 둥근 판. o: r 반지름, c 색, c2 아래쪽 색, b 테두리 색, bw 두께, soft 그림자 번짐, add 더하기 합성, a 투명도
    rect(x,y,w,h,o){if(w<=0||h<=0)return;const px=1/scale(),so=o.soft||0,pd=so+px,hw=w/2,hh=h/2,c1=col(o.c),c2=o.c2?col(o.c2):c1,r=Math.min(o.r||0,hw,hh),a0=A;if(o.a!=null)A*=o.a;
      push(x-pd,y-pd,x+w+pd,y+h+pd,-hw-pd,-hh-pd,hw+pd,hh+pd,c1,c2,hw,hh,r,o.bw||0,o.b?col(o.b):c1,1,so,px,o.add?1:0);A=a0},
    // 캐시 그림: 처음 한 번 draw(ctx)로 그리고 다음부터는 텍스처. lazy면 한 프레임에 조금씩만 그림(없으면 null)
    sprite(key,w,h,draw,o={}){const B=T.S*T.dpr,rt=scale()/B,q=o.px||(o.abs?Math.round(o.abs*20)/20:Math.max(.05,B*(SNAP.find(v=>v>=rt*.94)||4)*(o.q||1))),k=key+'@'+q.toFixed(3);let s=cache.get(k);if(s)return s;
      if(o.lazy&&budget<=0){T.busy=true;return null}
      const t0=performance.now(),pw=Math.ceil(w*q)+4,ph=Math.ceil(h*q)+4;
      if(pw>PAGE||ph>PAGE)return T.sprite(key,w,h,draw,{...o,abs:q*Math.min(PAGE/pw,PAGE/ph)*.95});
      const r=put(pw,ph);if(sc.width<pw||sc.height<ph){sc.width=Math.max(sc.width,pw);sc.height=Math.max(sc.height,ph)}
      sx.setTransform(1,0,0,1,0,0);sx.globalAlpha=1;sx.globalCompositeOperation='source-over';sx.shadowColor='transparent';sx.filter='none';sx.clearRect(0,0,pw,ph);sx.save();sx.setTransform(q,0,0,q,2,2);draw(sx,w,h);sx.restore();
      flush();gl.bindTexture(gl.TEXTURE_2D,r.p.t);cur=r.p.t;gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texSubImage2D(gl.TEXTURE_2D,0,r.x,r.y,gl.RGBA,gl.UNSIGNED_BYTE,sx.getImageData(0,0,pw,ph));
      s={t:r.p.t,w,h,pw,ph,e:2/q,u0:r.x/PAGE,v0:r.y/PAGE,u1:(r.x+pw)/PAGE,v1:(r.y+ph)/PAGE};s.w2=pw/q;s.h2=ph/q;cache.set(k,s);budget-=performance.now()-t0;return s},
    // 큰 그림(경기장 배경 등) 전용 텍스처. px: 실제 픽셀 크기
    bigTex(key,pw,ph,draw){let b=big.get(key);if(b)return b;const c=document.createElement('canvas');c.width=pw;c.height=ph;draw(c.getContext('2d'),pw,ph);b={t:newTex(pw,ph,c),big:1,u0:0,v0:0,u1:1,v1:1};if(big.size>5){const[k,v]=big.entries().next().value;gl.deleteTexture(v.t);big.delete(k)}big.set(key,b);return b},
    dropBig(pre){for(const[k,v]of[...big])if(k.startsWith(pre)){gl.deleteTexture(v.t);big.delete(k);cur=null}},
    img(s,x,y,w,h,o={}){if(!s)return;if(cur!==s.t){flush();gl.bindTexture(gl.TEXTURE_2D,s.t);cur=s.t}
      if(w==null){w=s.w;h=s.h}let c=WHITE;if(o.tint)c=col(o.tint);const a0=A;if(o.a!=null)A*=o.a;let x0=x,y0=y,x1=x+w,y1=y+h;
      if(!s.big){const kx=w/s.w,ky=h/s.h;x0-=s.e*kx;y0-=s.e*ky;x1=x0+s.w2*kx;y1=y0+s.h2*ky;
        // 그림 픽셀과 화면 픽셀의 크기가 같으면 자리를 픽셀에 딱 맞춤(반 픽셀 걸쳐 흐려지지 않게)
        if(M[1]===0&&M[2]===0&&M[0]>0&&M[3]>0&&Math.abs((x1-x0)*M[0]-s.pw)<.5&&Math.abs((y1-y0)*M[3]-s.ph)<.5){x0=(Math.round(x0*M[0]+M[4])-M[4])/M[0];y0=(Math.round(y0*M[3]+M[5])-M[5])/M[3];x1=x0+s.pw/M[0];y1=y0+s.ph/M[3]}}
      push(x0,y0,x1,y1,s.u0,s.v0,s.u1,s.v1,c,c,0,0,0,0,NONE,0,0,0,o.add?1:0);A=a0},
    // 부드러운 빛 점
    glow(x,y,r,c,a=1,add=true){const s=T.sprite('_glow',64,64,g=>{const q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.35,'rgba(255,255,255,.45)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64)});T.img(s,x-r,y-r,r*2,r*2,{tint:c,a,add})}
  };
  let budget=9,fr=0;
  // 지금 배율이 멈춰 있는지(여러 프레임째 같은 값). 멈춰 있으면 글자를 그 배율 그대로, 움직이는 중이면 단계 해상도로
  const SC=new Map(),still=m=>{if(Math.abs(m-T.S*T.dpr)<1e-6)return true;const k=m.toFixed(4);let e=SC.get(k);if(!e){if(SC.size>200)SC.clear();SC.set(k,e={f:fr,n:0})}if(e.f!==fr){e.n=fr-e.f===1?e.n+1:0;e.f=fr}if(e.n<4){T.busy=true;return false}return true};
  // 커졌다 작아지는 동안 그림을 매번 새로 만들지 않도록 해상도를 몇 단계로만
  const SNAP=[.25,.35,.5,.7,1,1.4,2,2.8,4];
  // ── 글자. o: s 크기, f 글꼴(d 이사만루·h/b G마켓), w 굵기, c 색, c2 아래쪽 색, al 정렬(0·.5·1), st 외곽선 색, sw 외곽선 두께, sh 아래 그림자 [dy,색], k 기울임, max 최대 폭(넘으면 줄임)
  const FM={},WM=new Map(),fnt=(o,s)=>`${o.w||(o.f==='d'?700:400)} ${s}px ${T.F[o.f||'b']},"Noto Sans KR",system-ui,sans-serif`;
  const mid=o=>{const k=(o.f||'b')+(o.w||'');if(FM[k]==null){mx.font=fnt(o,100);const m=mx.measureText('가');FM[k]=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/200}return FM[k]};
  T.fontReset=()=>{for(const k in FM)delete FM[k];WM.clear();wipe=true};
  T.tw=(t,o)=>{const k=(o.f||'b')+(o.w||'')+t;let w=WM.get(k);if(w==null){mx.font=fnt(o,64);w=mx.measureText(t).width/64;if(WM.size>6000)WM.clear();WM.set(k,w)}return w*o.s};
  T.text=(t,x,y,o)=>{t=String(t);if(!t)return 0;let w=T.tw(t,o),z=1;if(o.max&&w>o.max){z=o.max/w;w=o.max}
    // 폭을 줄일 때도 그림을 줄이지 않고 작은 글자로 새로 그림. 배율이 멈춰 있으면 화면 픽셀과 1:1(px)
    const fs=+(o.s*z).toFixed(3),sw=(o.sw||0)*z,dy=o.sh?o.sh[0]*z:0,px=M[1]===0&&M[2]===0&&M[0]>0&&Math.abs(M[0]-M[3])<1e-6&&still(M[0])?M[0]:0,pd=sw+2+(o.k?fs*.18:0)+Math.abs(dy),h=fs*1.5;
    const key='t'+t+'|'+fs+(o.f||'b')+(o.w||'')+(o.c||PAL.ink)+(o.c2||'')+(o.st||'')+(o.sw||'')+(o.sh?o.sh.join():'')+(o.k||'');
    const s=T.sprite(key,w+pd*2,h+pd*2,g=>{g.font=fnt(o,fs);g.textBaseline='alphabetic';g.lineJoin='round';let bx=pd,by=pd+h/2+mid(o)*fs;if(px){bx=Math.round(bx*px)/px;by=Math.round(by*px)/px}if(o.k){g.transform(1,0,-o.k,1,o.k*(pd+h/2),0)}
      if(o.sh){g.fillStyle=o.sh[1];g.strokeStyle=o.sh[1];if(sw){g.lineWidth=sw*2;g.strokeText(t,bx,by+dy)}g.fillText(t,bx,by+dy)}
      if(o.st){g.strokeStyle=o.st;g.lineWidth=sw*2;g.strokeText(t,bx,by)}
      if(o.c2){const q=g.createLinearGradient(0,by-fs*.8,0,by+fs*.1);q.addColorStop(0,o.c||'#fff');q.addColorStop(1,o.c2);g.fillStyle=q}else g.fillStyle=o.c||PAL.ink;g.fillText(t,bx,by)},px?{px}:{q:o.q});
    T.img(s,x-w*(o.al||0)-pd,y-h/2-pd,s.w,s.h,{a:o.a});return w};
  return T})();
