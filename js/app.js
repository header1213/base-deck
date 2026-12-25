// 시작점: 화면 크기에 맞추기, 매 프레임 그리기, 규칙 코드가 부르는 render(), 화면 전환
const APP={maxDt:.05,VW:390,VH:844,sb:0,mode:'port',ox:0,side:0,L:null,sw:0,
  // 화면 전환: 바탕색으로 잠깐 덮었다가 걷힘. 완전히 덮였을 때 f 실행
  wipe(f){if(reduced()){f();return}APP.wp={at:performance.now(),f};ui.inval()}};
function render(){if(SET.msg){ui.toast(SET.msg);SET.msg=''}if(SET.lmsg)SET.lmsg='';if(G){if(APP.lastG!==G){APP.lastG=G;gvReset()}gvSync()}else APP.lastG=null;sndBgm(!!G&&!G.over);ui.inval()}
{const cv=document.getElementById('cv');
 // 크기: port 세로(휴대폰) · wide 넓은 화면(가운데 세로 무대 + 양옆 정보) · land 가로로 눕힌 휴대폰
 function fit(){const w=innerWidth,h=innerHeight,nat=devicePixelRatio||1,dpr=Math.min(APP.q||4,nat),p=APP.px,ok=p&&dpr===nat&&Math.abs(p[0]-w*nat)<3&&Math.abs(p[1]-h*nat)<3;GV.warm=null;cv.style.width=w+'px';cv.style.height=h+'px';gx.resize(w,h,dpr,ok?p:null);APP.w=w;APP.h=h;gx.dropBig('st');ui.inval()}
 // 실제로 보이는 높이가 창 높이보다 작으면(브라우저 막대, 제스처 막대) 그만큼 아래를 비움. 글자를 치는 동안의 키보드는 셈하지 않음
 const inset=document.createElement('div');inset.style.cssText='position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none';document.body.append(inset);
 function measure(){if(innerWidth!==APP.w||innerHeight!==APP.h)fit();if(document.activeElement&&document.activeElement.id==='tin')return;const v=visualViewport,hid=v&&Math.abs(v.scale-1)<.02?innerHeight-v.height-v.offsetTop:0,b=Math.max(hid>1&&hid<innerHeight*.25?hid:0,inset.offsetHeight);if(b!==APP.bpx){APP.bpx=b;ui.inval()}}
 function layout(){const{w,h}=APP;APP.side=0;APP.ox=0;if(w/h<.78){APP.mode='port';APP.S=Math.min(w/390,h/660);APP.VH=h/APP.S;APP.VW=Math.min(w/APP.S,440);APP.ox=(w/APP.S-APP.VW)/2}
   else if(h>=540||!G){APP.mode='wide';APP.S=h/800;APP.VH=800;APP.VW=430;APP.ox=(w/APP.S-430)/2;if(APP.ox>240)APP.side=Math.min(380,APP.ox-28)}
   else{APP.mode='land';APP.S=h/430;APP.VH=430;APP.VW=w/APP.S}
   APP.sb=(APP.bpx||0)/APP.S}
 let lt=0,lf=0;
 function frame(){requestAnimationFrame(frame);if(document.hidden)return;const t=performance.now();
   // 움직임이 없으면 30프레임, 있으면 최대 프레임으로
   // 느린 기기: 움직이는 장면이 그 기기의 평소 프레임보다 훨씬 느리면 해상도를 2배로 낮춤. 평소 프레임(base)은 그리지 않고 지나간 때의 간격으로 잼(절전 모드의 30프레임을 느린 것으로 보지 않게)
   const iv=t-(APP.rt||t);APP.rt=t;if(iv>0&&iv<200){if(APP.skip)APP.base=APP.base?APP.base*.95+iv*.05:iv;else if(ui.need&&APP.wn&&t>9000&&APP.base){APP.avg=(APP.avg||iv)*.97+iv*.03;if(APP.avg>Math.max(28,APP.base*1.7)&&(APP.sn=(APP.sn||0)+1)>90&&!APP.q&&(devicePixelRatio||1)>2){APP.q=2;fit()}else if(APP.avg<=28)APP.sn=0}}APP.wn=ui.need;APP.skip=!ui.need&&t-lf<31;
   if(!ui.need&&t-lf<31)return;lf=t;gx.dt=Math.min(APP.maxDt,(t-lt)/1000||.016);lt=t;gx.t=t/1000;if(!(t-APP.mt<500)){APP.mt=t;measure()}layout();if(APP.th!==THEME()){APP.th=THEME();Object.assign(PAL,THEMES[APP.th]);ui.relayout();document.documentElement.style.background=PAL.bg}ui.begin();gx.begin(APP.S,PAL.bg);gx.busy=false;
   try{draw()}catch(e){console.error(e);APP.err=(APP.err||0)+1;if(APP.err===1)setTimeout(()=>{throw e},0)}
   ui.end();gx.end();if(gx.busy)ui.inval()}
 function draw(){const{VW,VH,ox}=APP;gx.move(ox,0);
   if(ox>1){const W=VW+ox*2;gx.rect(-ox,0,W,VH,{c:PAL.bg});if(!G&&APP.h<540&&ox>150){gx.text('세로로 돌리면',-ox/2-7,VH/2-22,{s:26,w:700,al:.5});gx.text('더 크게 볼 수 있어요',-ox/2-7,VH/2+18,{s:24,al:.5,c:PAL.mut})}if(!G||APP.mode!=='land'){gx.save();gx.clip(0,0,VW,VH);G?0:drawHome();gx.restore()}if(G){if(APP.side){gx.save();drawGameClip();gx.restore()}else drawGame()}}
   else G?drawGame():drawHome();
   ui.drawToast(VW/2,VH*(G?.56:.8));wipe()}
 // 넓은 화면의 경기: 무대는 가운데 열 안에, 정보 판은 양옆에
 const drawGameClip=()=>drawGame();
 function wipe(){const q=APP.wp;if(!q)return;ui.inval();const{VW,VH,ox}=APP,t=(performance.now()-q.at)/1000,d=.18;if(t>=d&&q.f){const f=q.f;q.f=null;f()}if(t>d*2+.06){APP.wp=null;return}
   ui.hit('wipe',-ox,0,VW+ox*2,VH,{block:1});gx.rect(-ox,0,VW+ox*2,VH,{c:PAL.bg,a:t<d?easeIO(t/d):1-easeIO((t-d-.06)/d)})}
 let ok=false;try{ok=gx.init(cv)}catch(e){console.error(e)}
 if(!ok)document.getElementById('nogl').hidden=false;
 else{ui.bind(cv);addEventListener('resize',()=>{fit();measure()});if(window.visualViewport)visualViewport.addEventListener('resize',measure);fit();measure();
   try{new ResizeObserver(L=>{const b=L[0].devicePixelContentBoxSize;if(!b)return;const p=[b[0].inlineSize,b[0].blockSize],q=APP.px;if(!q||q[0]!==p[0]||q[1]!==p[1]){APP.px=p;fit()}}).observe(cv,{box:'device-pixel-content-box'})}catch(e){}
   cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{gx.setup();fit()});
   addEventListener('keydown',e=>{if(ui.keys)ui.keys(e)});
   // 글꼴이 도착하면(여러 조각이면 모아서 한 번) 글자 그림을 다시 만듦
   let ft=0;const fin=()=>{clearTimeout(ft);ft=setTimeout(()=>{gx.fontReset();ui.relayout();ui.inval()},100)};addEventListener('fontin',fin);if(document.fonts){document.fonts.ready.then(fin);document.fonts.addEventListener&&document.fonts.addEventListener('loadingdone',fin)}
   render();requestAnimationFrame(frame)}}
