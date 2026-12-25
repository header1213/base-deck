// 시작점: 화면 크기에 맞추기, 매 프레임 그리기, 규칙 코드가 부르는 render(), 화면 전환
const APP={maxDt:.05,VW:390,VH:844,mode:'port',ox:0,side:0,L:null,sw:0,
  // 화면 전환: 비스듬한 줄이 덮었다가 걷힘. 완전히 덮였을 때 f 실행
  wipe(f){if(reduced()){f();return}APP.wp={at:performance.now(),f};ui.inval()}};
function render(){if(SET.msg){ui.toast(SET.msg);SET.msg=''}if(SET.lmsg)SET.lmsg='';if(G){if(APP.lastG!==G){APP.lastG=G;gvReset()}gvSync()}else APP.lastG=null;sndBgm(!!G&&!G.over);ui.inval()}
{const cv=document.getElementById('cv');
 // 크기: port 세로(휴대폰) · wide 넓은 화면(가운데 세로 무대 + 양옆 정보) · land 가로로 눕힌 휴대폰
 function fit(){const w=innerWidth,h=innerHeight,dpr=Math.min(APP.q||3,devicePixelRatio||1);GV.warm=null;cv.style.width=w+'px';cv.style.height=h+'px';gx.resize(w,h,dpr);APP.w=w;APP.h=h;gx.dropBig('st');ui.inval()}
 function layout(){const{w,h}=APP;APP.side=0;APP.ox=0;if(w/h<.78){APP.mode='port';APP.S=Math.min(w/390,h/660);APP.VH=h/APP.S;APP.VW=Math.min(w/APP.S,440);APP.ox=(w/APP.S-APP.VW)/2}
   else if(h>=540||!G){APP.mode='wide';APP.S=h/800;APP.VH=800;APP.VW=430;APP.ox=(w/APP.S-430)/2;if(APP.ox>240)APP.side=Math.min(380,APP.ox-28)}
   else{APP.mode='land';APP.S=h/430;APP.VH=430;APP.VW=w/APP.S}}
 let lt=0,lf=0;
 function frame(){requestAnimationFrame(frame);if(document.hidden)return;const t=performance.now();
   // 움직임이 없으면 30프레임, 있으면 최대 프레임으로
   // 느린 기기: 움직이는 장면이 계속 40프레임 아래면 해상도를 낮춤
   if(ui.need&&t-lf<300&&t>9000){APP.avg=(APP.avg||16)*.96+(t-lf)*.04;if(APP.avg>25&&(APP.q||3)>1.5&&(devicePixelRatio||1)>1.5){APP.q=(APP.q||Math.min(3,devicePixelRatio))-.5;APP.avg=16;fit()}}
   if(!ui.need&&t-lf<31)return;lf=t;gx.dt=Math.min(APP.maxDt,(t-lt)/1000||.016);lt=t;gx.t=t/1000;layout();ui.begin();gx.begin(APP.S,'#081226');gx.busy=false;
   try{draw()}catch(e){console.error(e);APP.err=(APP.err||0)+1;if(APP.err===1)setTimeout(()=>{throw e},0)}
   ui.end();gx.end();if(gx.busy)ui.inval()}
 function draw(){const{VW,VH,ox}=APP;gx.move(ox,0);
   if(ox>1){const W=VW+ox*2;gx.save();gx.move(-ox,0);const z=Math.max(W/400,VH/520);gx.save();gx.zoom(z);gx.move(0,120);drawStadium(CAMS.bat,[0,-120,W/z,VH/z-120],{cheer:.1});gx.restore();gx.rect(0,0,W,VH,{c:'#0a2456',c2:'#050c1c',a:.78});gx.restore();gx.rect(-14,-10,VW+28,VH+20,{r:0,c:'#000',soft:16,a:.5});if(!G&&APP.h<540&&ox>150){gx.text('세로로 돌리면',-ox/2-7,VH/2-22,{s:26,f:'h',w:700,al:.5,c:'#fff'});gx.text('더 크게 볼 수 있어요',-ox/2-7,VH/2+18,{s:26,f:'h',w:700,al:.5,c:'#ffe169'})}if(!G||APP.mode!=='land'){gx.save();gx.clip(0,0,VW,VH);G?0:drawHome();gx.restore()}if(G){if(APP.side){gx.save();drawGameClip();gx.restore()}else drawGame()}}
   else G?drawGame():drawHome();
   ui.drawToast(VW/2,VH*(G?.56:.8));wipe()}
 // 넓은 화면의 경기: 무대는 가운데 열 안에, 정보 판은 양옆에
 const drawGameClip=()=>drawGame();
 function wipe(){const q=APP.wp;if(!q)return;ui.inval();const{VW,VH,ox}=APP,W=VW+ox*2+200,t=(performance.now()-q.at)/1000,a=.34,h=.1;if(t>=a&&q.f){const f=q.f;q.f=null;f()}if(t>a*2+h){APP.wp=null;return}
   ui.hit('wipe',-ox,0,W,VH,{block:1});const k=t<a?easeIO(t/a):1,o=t>a+h?easeIO((t-a-h)/a):0;gx.save();gx.move(-ox-100,0);['#ffce2e','#ea0029','#0b56b8'].forEach((c,i)=>{const n=7,sh=VH/n;for(let j=0;j<n;j++){const d=(j%2?1:-1),e=clamp(k*1.3-i*.1),x0=d>0?-W*(1-e):W*(1-e),x1=d>0?W*clamp(o*1.3-(2-i)*.1):-W*clamp(o*1.3-(2-i)*.1);gx.rect(x0+x1,j*sh-1,W,sh+2,{c})}});gx.restore();if(k>=1&&!o)drawBall(VW/2,VH/2,44,gx.t*9)}
 let ok=false;try{ok=gx.init(cv)}catch(e){console.error(e)}
 if(!ok)document.getElementById('nogl').hidden=false;
 else{ui.bind(cv);addEventListener('resize',fit);fit();
   cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{gx.setup();fit()});
   addEventListener('keydown',e=>{if(ui.keys)ui.keys(e)});
   if(document.fonts){document.fonts.ready.then(()=>{gx.fontReset();ui.relayout();ui.inval()});document.fonts.addEventListener&&document.fonts.addEventListener('loadingdone',()=>{gx.fontReset();ui.relayout();ui.inval()})}
   render();requestAnimationFrame(frame)}}
