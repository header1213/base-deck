// 메인 화면(상점·덱·플레이·친구/기록·설정)과 창들. 모두 gfx/ui로 그림. 누르면 homeAct()로 상태를 바꿈
const TABS=[['shop','상점'],['deck','덱'],['play','플레이'],['soc','친구·기록'],['set','설정']];
const tabIx=k=>Math.max(0,TABS.findIndex(([x])=>x===k));
const ICON={shop:'M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8zM9 8V6a3 3 0 0 1 6 0v2',deck:'M6 5h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM9 3h9a2 2 0 0 1 2 2v13',play:'M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 0 1 17 0zM7.5 5.5c2.2 3.6 2.2 9.4 0 13M16.5 5.5c-2.2 3.6-2.2 9.4 0 13',soc:'M12.2 9a3.2 3.2 0 1 1-6.4 0a3.2 3.2 0 0 1 6.4 0zM3.5 19c.6-3 2.9-4.6 5.5-4.6s4.9 1.6 5.5 4.6M19.4 8a2.4 2.4 0 1 1-4.8 0a2.4 2.4 0 0 1 4.8 0zM15.5 13.6c2.6-.4 4.6 1.2 5 4',set:'M15.4 12a3.4 3.4 0 1 1-6.8 0a3.4 3.4 0 0 1 6.8 0zM12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M5.5 18.5l2.1-2.1M16.4 7.6l2.1-2.1',pen:'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',x:'M6 6l12 12M18 6L6 18',exit:'M14 4H6v16h8M10 12h10M16 8l4 4-4 4',info:'M5 6h14M5 12h14M5 18h9',replay:'M5 12a7 7 0 1 0 2.4-5.3M7 3v4h4',swap:'M4 8h14l-4-4M20 16H6l4 4'};
const drawIcon=(k,x,y,s,c='#fff',w=2.1)=>gx.img(gx.sprite('ic'+k+c+w,24,24,g=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.stroke(new Path2D(ICON[k]))},{q:s/24*1.2}),x-s/2,y-s/2,s,s);
const coin=(x,y,r,dia)=>gx.img(gx.sprite('coin'+(dia?1:0),24,24,g=>{if(dia){sticker(g,[[new Path2D('M12,2L21,10L12,22L3,10Z'),lg(g,0,2,0,22,'#c8f4ff','#3ab4f5','#1467c4')]],0,2.2);g.fillStyle='rgba(255,255,255,.65)';g.fill(new Path2D('M12,4L7,10H12Z'))}else{sticker(g,[[PE(12,12,9.5,9.5),lg(g,0,2,0,22,'#fff0a0','#ffc61e','#d98a00')]],0,2.2);g.strokeStyle='#b06c00';g.lineWidth=1.6;g.beginPath();g.arc(12,12,5.8,0,7);g.stroke()}}),x-r,y-r,r*2,r*2);

// ── 창: 뒤를 어둡게 하고 가운데에 튀어나오는 판. 내용 높이에 맞춰 크기가 정해지고 넘치면 스크롤
const MH={};
function modal(id,title,body,o={}){
  const{VW,VH}=APP,e=ui.age('m:'+id,.3),k=backOut(e/.26),w=Math.min(o.w||358,VW-20),btn=o.btns?66:14,hd=o.title===0?16:48,ch=MH[id]||200,h=Math.min(VH-48,ch+hd+btn),x=(VW-w)/2,y=(VH-h)/2;
  gx.rect(0,0,VW,VH,{c:'#050c1c',a:.66*Math.min(1,e*6)});ui.hit('m#'+id,0,0,VW,VH,{block:1,mute:1,fn:o.close});
  gx.at(VW/2,VH/2,{s:.86+.14*k,a:Math.min(1,e*8)},()=>{gx.move(-VW/2,-VH/2);ui.panel(x,y,w,h,'paper',{r:20,d:6,soft:22});ui.hit('mb#'+id,x,y,w,h,{});
    if(title){ui.ribbon(title,x+w/2,y-14,38,{al:.5,c:o.c1,c2:o.c2,dk:o.dk})}
    ui.scroll('ms:'+id,x+6,y+hd-14,w-12,h-hd-btn+16,W=>{const f=ui.flow(12,8,W-24);body(f);MH[id]=f.y+4;return f.y+4});
    if(o.close)xBtn('mx:'+id,x+w-16,y+4,o.close);
    if(o.btns){const n=o.btns.length,gap=10,bw=(w-32-gap*(n-1))/n;o.btns.forEach((b,i)=>ui.btn('mb:'+id+i,x+16+i*(bw+gap),y+h-58,bw,42,b[0],{st:b[1]||'white',fn:b[2],off:b[3],s:16}))}})}
const xBtn=(id,x,y,fn)=>{const d=ui.isDown(id)?.9:1;gx.at(x,y,{s:d},()=>{gx.rect(-17,-15,34,36,{r:18,c:PAL.navy});gx.rect(-15,-15,30,33,{r:15,c:'#86000f'});gx.rect(-15,-15,30,30,{r:15,c:'#ff6b7c',c2:'#d8001f'});drawIcon('x',0,0,18,'#ffffff',3.2)});ui.hit(id,x-22,y-22,44,46,{fn})};

function drawHome(){
  const{VW,VH}=APP,tab=SET.tab||'play',ti=tabIx(tab),top=54,nav=74;
  // 배경 구장(플레이 탭에서 가장 선명)
  const z=VW/400*1.12,pos=ui.a('tabpos',ti+(APP.sw||0),APP.sw?60:15),near=clamp(1-Math.abs(pos-2));
  gx.save();gx.move(VW/2,0);gx.zoom(z);gx.move(-200-(pos-2)*16,150);const win=[-60,-150,460,VH/z-150];drawStadium(CAMS.bat,win,{cheer:.12});homeMascots();gx.restore();
  gx.rect(0,0,VW,VH,{c:THEME()==='dark'?'#071430':'#0a2c66',c2:'#061533',a:.82*(1-near)+.04});gx.rect(0,VH-330,VW,330,{c:'#06153300',c2:'#061533',a:.75});
  TABS.forEach(([k],i)=>{const d=i-pos;if(Math.abs(d)>=.999)return;gx.save();gx.move(d*VW,0);if(!SET.modal)ui.swipe=null;TAB_DRAW[k](top,VH-nav,VW,VH);gx.restore()});
  // 옆으로 밀어 탭 바꾸기
  if(!SET.modal&&SET.step!=='wait')ui.swipe={move(dx){const e=(dx>0&&ti===0)||(dx<0&&ti===TABS.length-1);APP.sw=-(e?dx/3:dx)/VW},end(dx,v){const go=Math.abs(dx)>VW*.2||Math.abs(v)>420,j=ti+(dx<0?1:-1);APP.sw=0;if(go&&j>=0&&j<TABS.length)homeAct('tab',TABS[j][0])}};
  // 위: 재화
  gx.rect(0,0,VW,top-6,{c:'#0c1a38',c2:'#152a56'});gx.rect(0,top-6,VW,2.5,{c:PAL.gold});gx.rect(0,top-3.5,VW,8,{c:'#050b18',c2:'#050b1800',a:.5});
  const res=(x,w,ic,t,plus)=>{gx.rect(x,11,w,26,{r:13,c:'#060d1e',b:'#3a5488',bw:1.3});ic(x+4,24);gx.text(t,x+w-(plus?12:12),24.5,{s:14,f:'h',w:700,c:'#fff',al:1})};
  gx.at(26,24,{},()=>{gx.rect(-15,-15,30,30,{r:9,c:PAL.navy});gx.rect(-13,-13,26,26,{r:7.5,c:'#ff5b6e',c2:'#d8001f'});gx.text(PROF.lv,0,.5,{s:16,f:'d',w:700,al:.5,c:'#fff',st:'#86000f',sw:2})});gx.text('신인 감독',48,24.5,{s:13.5,f:'h',w:700,c:'#e6efff'});
  res(VW-206,104,(x,y)=>coin(x+3,y,13),PROF.gold.toLocaleString());res(VW-92,82,(x,y)=>coin(x+3,y,13,1),PROF.dia);
  // 아래: 탭
  const ny=VH-nav;gx.rect(0,ny-8,VW,10,{c:'#050b1800',c2:'#050b18',a:.6});gx.rect(0,ny,VW,nav,{c:'#1b2f5c',c2:'#0c1a38'});gx.rect(0,ny,VW,2,{c:'#5077c4'});const cw=VW/TABS.length,ax=ui.a('navx',ti*cw,18);
  gx.rect(ax+3,ny-9,cw-6,nav+3,{r:14,c:PAL.navy});gx.rect(ax+5,ny-7,cw-10,nav+8,{r:12,c:'#ff5b6e',c2:'#c9001c'});gx.rect(ax+8,ny-5,cw-16,20,{r:9,c:'#ffffff66',c2:'#ffffff08'});
  TABS.forEach(([k,n],i)=>{const on=k===tab,q=ui.spr('nav'+k,on?1:0,300,16);gx.at(cw*(i+.5),ny+27-q*7,{s:1+q*.22},()=>drawIcon(k,0,0,27,on?'#ffffff':'#8fa9da',on?2.5:2.1));gx.text(n,cw*(i+.5),ny+56,{s:11.5,f:'h',w:700,al:.5,c:on?'#fff':'#8fa9da',max:cw-6});ui.hit('tab:'+k,cw*i,ny-6,cw,nav+6,{mute:1,fn:()=>homeAct('tab',k)})});
  drawModals()}
// 배경에서 서성이는 말들
const MASC=[['P',.0],['SS',.9],['2B',1.7],['3B',2.6],['1B',3.3],['LF',4.4],['RF',5.2],['CF',6]];
function homeMascots(){const c=CAMS.bat,R=['jet','laser','cannon','drill'];MASC.map(([k,o],i)=>{const[X,Z]=wp(FIELD[k][2]);return[Z,X,o,i]}).sort((a,b)=>b[0]-a[0]).forEach(([Z,X,o,i])=>{const[x,y,s]=P3(X,Z,0,c),k=figK(s,c),t=gx.t*1.5+o,h=Math.max(0,Math.sin(t))*(Math.sin(t*.5)>.2?1:0);gx.rect(x-k*.3,y-k*.08,k*.6,k*.16,{r:k*.08,c:'#000',a:.3});gx.at(x,y-h*k*.22,{r:Math.sin(t*2)*.03,sx:1+h*-.04,sy:1+h*.05},()=>pawnSpr(0,0,k,{col:TCOL[i%2],role:R[i%4],mode:SKIN.on,glove:1}))})}

const TAB_DRAW={
  play(y0,y1,W){
    const t=gx.t,H=y1-y0;
    // 로고
    const li=LOGO.text&&LOGO.icon,lw=Math.min(216,H*.36),ly=y0+22;if(li){const a=ui.age('logo',.8),s=backOut(a/.5),ih=lw*.5;gx.at(W/2,ly+ih*.62,{s,r:Math.sin(t*.9)*.008},()=>{const ic=gx.sprite('lgi',100,126,g=>g.drawImage(LOGO.icon,0,0,100,126),{q:.9}),tx=gx.sprite('lgt',200,200*LOGO.text.height/LOGO.text.width,(g,w,h)=>g.drawImage(LOGO.text,0,0,w,h),{q:1.2}),th=lw*LOGO.text.height/LOGO.text.width;gx.move(-ih*.12,0);gx.at(-lw*.5,0,{r:-.05+Math.sin(t*1.3)*.03},()=>gx.img(ic,-ih*.42,-ih*.53,ih*.84,ih*1.06));gx.img(tx,-lw*.5+ih*.46,-th/2,lw,th)})}
    gx.text('구종과 코스를 숨기는 투수, 카드로 노려치는 타자',W/2,ly+lw*.62+10,{s:12.5,f:'h',w:700,al:.5,c:'#fff',st:'#0c1e44',sw:2.6,max:W-40});
    // 일일 미션
    const my0=ly+lw*.62+30;ui.panel(16,my0,W-32,44,'glass',{r:14});ui.chip('일일 미션',26,my0+22,{c:'#ff5b6e',c2:'#d8001f',s:11.5,r:6});gx.text(MIS_DAY.t,104,my0+16,{s:13.5,f:'h',w:700,c:'#fff',max:150});gx.rect(104,my0+28,170,7,{r:4,c:'#050b18'});gx.rect(104,my0+28,Math.max(7,170*MIS_DAY.v/MIS_DAY.n),7,{r:4,c:'#ffe169',c2:'#f7a90a'});gx.text(`${MIS_DAY.v} / ${MIS_DAY.n}`,W-30,my0+22,{s:14,f:'h',w:700,c:PAL.gold,al:1});ui.hit('mis',16,my0,W-32,44,{fn:()=>homeAct('mispanel')});
    // 아래: 덱 두 장과 플레이 볼
    const by=y1-16,P=myP(),T=myBt(),pw=Math.min(88,H*.13),cy=by-104;
    const side=(id,x,rot,k,lab,D,ok,v)=>{const dn=ui.isDown(id);gx.at(x,cy-6,{r:rot,s:dn?.95:1},()=>{drawPCard(k,-pw/2,-pw*.7,pw)});ui.panel(x-50,by-36,100,34,'navy',{r:10,d:3,flat:1});gx.text(lab,x,by-27,{s:10,f:'h',w:700,al:.5,c:'#9fc0ff'});gx.text(D.name,x,by-13.5,{s:13,f:'h',w:700,al:.5,c:'#fff',max:90});if(!ok)ui.chip('미완성',x,cy-pw*.7-4,{al:.5,c:'#ff5b6e',c2:'#d8001f',s:11,b:'#fff'});ui.hit(id,x-54,cy-pw*.7-6,108,by-cy+pw*.7+8,{fn:()=>homeAct('deckpanel',v)})};
    side('dk:p',66,-.07,pcKey(P),'투수 덱',P,pOk(P),'p');side('dk:b',W-66,.07,lineupOf(T).find(Boolean)||'p01','타자 덱',T,bOk(T),'b');
    const pr=62,px=W/2,py=by-pr-4,dn=ui.isDown('play'),pl=1+Math.sin(t*2.6)*.018;gx.glow(px,py,pr*1.9,'#ffd84a',.35+.15*Math.sin(t*2.6));gx.at(px,py,{s:dn?.93:pl},()=>{gx.rect(-pr-3,-pr-3,pr*2+6,pr*2+13,{r:pr+4,c:PAL.navy});gx.rect(-pr,-pr+7,pr*2,pr*2,{r:pr,c:'#86000f'});gx.img(gx.sprite('pbtn',130,130,g=>{const q=g.createRadialGradient(48,34,6,65,65,64);q.addColorStop(0,'#ff8b97');q.addColorStop(.4,'#f3223f');q.addColorStop(1,'#c2001a');g.fillStyle=q;g.beginPath();g.arc(65,65,64,0,7);g.fill();g.strokeStyle='rgba(255,255,255,.92)';g.lineWidth=3;for(const d of[-1,1]){g.beginPath();g.arc(65+d*74,65,54,d>0?2.32:-.82,d>0?3.96:.82);g.stroke();for(let i=-4;i<=4;i++){const a=(d>0?Math.PI:0)+i*.17,x=65+d*74+Math.cos(a)*54,y=65+Math.sin(a)*54;g.beginPath();g.moveTo(x-5*d,y-4);g.lineTo(x+4*d,y+1);g.stroke()}}g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.ellipse(65,27,36,15,0,0,7);g.fill()}),-pr,-pr,pr*2,pr*2);
      gx.text('PLAY',0,-15,{s:33,f:'d',w:700,al:.5,c:'#fff',c2:'#ffe9a8',st:'#5c0010',sw:4,sh:[2.5,'#5c0010'],k:.14});gx.text('BALL',0,17,{s:33,f:'d',w:700,al:.5,c:'#fff',c2:'#ffe9a8',st:'#5c0010',sw:4,sh:[2.5,'#5c0010'],k:.14})});ui.hit('play',px-pr,py-pr,pr*2,pr*2+8,{mute:1,fn:()=>homeAct('playball')});
    // 게임 모드
    const mw=226,mh=38,m0=Math.min(cy-pw*.7,py-pr)-58;ui.btn('mode',W/2-mw/2,m0,mw,mh,modeLabel(),{st:'white',s:14.5,fn:()=>homeAct('modepanel')});ui.chip('게임 모드',W/2,m0-5,{al:.5,s:10.5,c:PAL.navy,tc:PAL.gold});
  },
  deck(y0,y1,W){
    const pit=(SET.dk||'bat')==='pit',B=pit?myP():myBt(),kd=pit?'p':'b',D=decks(),cur=D[kd+'cur'];
    ui.panel(6,y0+6,W-12,y1-y0-16,'paper',{r:18,d:4});let y=y0+14;
    ui.seg('dk',16,y,W-32,36,[['bat','타자 덱'],['pit','투수 덱']],pit?'pit':'bat',v=>homeAct('dk',v));y+=46;
    // 덱 칸
    D[kd].forEach((d,i)=>{const x=16+i*41,on=i===cur,ok=(pit?pOk:bOk)(d);ui.btn('slot'+i,x,y,34,30,i+1,{st:on?'gold':'white',s:15,r:9,d:3,fn:()=>homeAct('slot',i)});if(!ok){gx.rect(x+27,y-5,12,12,{r:6,c:PAL.red,b:'#fff',bw:1.6})}});
    const nx=16+5*41+4,nw=W-16-nx;ui.field('dname',nx,y-1,nw,32,{get:()=>B.name,set:v=>{B.name=v.slice(0,12)},max:12,s:14.5,ph:'덱 이름',done(){if(!B.name.trim())B.name=(pit?'투수 덱 ':'타자 덱 ')+(cur+1);B.name=B.name.trim();saveMy()}});drawIcon('pen',nx+nw-13,y+15,15,'#7d90b0');y+=42;
    if(!pit){ui.seg('bv',16,y,W-32,30,[['cards','스윙 카드'],['order','선수 카드']],SET.bv||'cards',v=>homeAct('bv',v));y+=38}
    gx.rect(12,y-2,W-24,1.5,{c:'#c4d1e5'});
    ui.scroll('deck'+(pit?'p':(SET.bv||'cards')),8,y,W-16,y1-y-12,w=>pit?deckPit(w):(SET.bv||'cards')==='order'?deckOrder(w):deckCards(w))},
  shop(y0,y1,W){page(y0,y1,W,'shop','상점',f=>{
    f.muted('카드팩은 준비 중이에요.');const cw=(f.w-12)/2;[['기본 카드팩','스윙 카드 3장','500',0],['프리미엄 카드팩','스윙 카드 5장 · 희귀 1장 확정','100',1]].forEach(([a,b,c,p],i)=>{const x=f.x+i*(cw+12),y=f.y;ui.panel(x,y,cw,190,'paper',{r:14,d:4});gx.at(x+cw/2,y+62,{r:Math.sin(gx.t*1.2+i)*.03},()=>{gx.rect(-34,-46,68,94,{r:8,c:PAL.navy});gx.rect(-32,-44,64,90,{r:6.5,c:p?'#ffe169':'#3d97ff',c2:p?'#e08a00':'#0b4aa8'});gx.rect(-32,-44,64,13,{r:5,c:'#ffffff55'});gx.rect(-32,32,64,13,{r:5,c:'#00000030'});drawBall(0,-1,20,gx.t*.4)});gx.text(a,x+cw/2,y+124,{s:14.5,f:'h',w:700,al:.5});gx.text(b,x+cw/2,y+142,{s:10.8,al:.5,c:PAL.mut,max:cw-14});gx.rect(x+cw/2-38,y+154,76,26,{r:13,c:'#c9d5e6'});coin(x+cw/2-20,y+167,8.5,p);gx.text(c,x+cw/2+8,y+167.5,{s:14,f:'h',w:700,al:.5,c:'#6b7b94'})});f.y+=206;
    f.h('선수 스킨');f.muted('선수 말에 역할군 장식을 더해요. 한 번에 하나만 적용되고, 적용 중인 스킨을 다시 누르면 해제돼요.');
    Object.entries(SKINS).forEach(([k,S])=>{const own=SKIN.own.includes(k),on=SKIN.on===k,y=f.y;ui.panel(f.x,y,f.w,104,'paper',{r:14,d:4,c:on?'#fff6d6':'#fff',c2:on?'#ffe7a0':'#e6edf8'});gx.save();gx.clip(f.x+6,y+6,126,92);gx.rect(f.x+6,y+6,126,92,{r:10,c:'#7cc3ff',c2:'#d8f0ff'});gx.rect(f.x+6,y+70,126,28,{r:10,c:'#58b660',c2:'#3a8f49'});gx.restore();['jet','laser','cannon','drill'].forEach((r,i)=>{const h=Math.abs(Math.sin(gx.t*2+i))*3;pawnSpr(f.x+24+i*30,y+88-h,46,{col:TCOL[i%2],role:r,mode:k})});gx.text(S.n,f.x+142,y+20,{s:16,f:'h',w:700});ui.rich(S.d,f.x+142,y+32,f.w-152,{s:11.5,c:PAL.mut});ui.btn('skin'+k,f.x+f.w-112,y+64,100,28,on?'해제':own?'적용':`무료 받기`,{st:on?'red':own?'blue':'gold',s:14,d:3,fn:()=>homeAct('skin',k)});f.y+=118});
    f.h('외형');const q=(f.w-12)/2;['배트','유니폼','구장','카드 테두리'].forEach((a,i)=>{const x=f.x+(i%2)*(q+12),y=f.y+(i>>1)*56;gx.rect(x,y,q,46,{r:12,c:'#d9e3f1',b:'#b8c6dc',bw:1.4});gx.text(a,x+14,y+23,{s:14,f:'h',w:700,c:'#5d6b83'});ui.chip('준비 중',x+q-12,y+23,{al:1,c:'#93a3bd',s:10.5})});f.y+=116})},
  soc(y0,y1,W){page(y0,y1,W,'soc','친구 · 기록',f=>{f.h('친구와 대전');f.p('방 코드로 친구와 실시간 대전을 해요.');ui.btn('online',f.x,f.y,f.w,48,'실시간 대전 열기',{st:'blue',s:17,fn:()=>homeAct('online')});f.y+=66;f.h('기록');gx.rect(f.x,f.y,f.w,88,{r:14,c:'#dde7f4',b:'#b8c6dc',bw:1.4});ui.rich('전적, 통계, 하이라이트는<br>계정 연동 후 제공할 예정이에요.',f.x+12,f.y+25,f.w-24,{s:13.5,al:.5,c:PAL.mut});f.y+=100})},
  set(y0,y1,W){page(y0,y1,W,'set','설정',f=>{
    const row=(t,sub,fn)=>{const y=f.y;gx.rect(f.x,y,f.w,54,{r:13,c:'#ffffff',c2:'#eef3fa',b:'#c0cee2',bw:1.4});gx.text(t,f.x+14,y+(sub?19:27),{s:15,f:'h',w:700});if(sub)gx.text(sub,f.x+14,y+38,{s:11.5,c:PAL.mut,max:f.w-100});fn(f.x+f.w-12,y+27);f.y+=62},tg=(t,sub,k,on)=>row(t,sub,(x,y)=>ui.toggle('set:'+k,x-54,y-14,on,()=>homeAct(k)));
    row('게임 규칙','타석의 흐름, 판정, 덱 만들기',(x,y)=>ui.btn('rules',x-74,y-16,74,28,'보기',{st:'blue',s:14,d:3,fn:()=>homeAct('rules')}));
    tg('결과 자동 넘기기','판정이 끝나면 다음 투구로 저절로 넘어가요','auto',autoOn());tg('효과음','','sfx',SND.on.sfx);tg('왼손잡이 모드','필살기·도루 버튼을 왼쪽에 둬요','lefty',PREF.lefty);tg('도루 유지하기','타석이 바뀌어도 도루 ON을 유지해요','stlkeep',PREF.stealKeep);tg('야간 경기','구장이 밤 풍경으로 바뀌어요','theme',THEME()==='dark');
    row('내 덱 기본값으로','지금 고른 투수 덱과 타자 덱을 되돌려요',(x,y)=>ui.btn('reset',x-74,y-16,74,28,'초기화',{st:'red',s:14,d:3,fn:()=>{SET.modal='reset'}}));f.y+=4;gx.text('버전 '+VER,f.x+f.w,f.y+8,{s:12,al:1,c:PAL.mut});f.y+=24})}};
// 상점·친구·설정의 공통 틀
function page(y0,y1,W,id,t,body){ui.panel(6,y0+22,W-12,y1-y0-32,'paper',{r:18,d:4});ui.scroll('pg'+id,10,y0+40,W-20,y1-y0-54,w=>{const f=ui.flow(12,8,w-24);body(f);return f.y+10});ui.ribbon(t,W/2,y0+7,34,{al:.5})}

// ── 덱: 스윙 카드
function deckCards(w){
  const B=myBt(),n=deckN(B.deck),cst=deckC(B.deck),srt=SET.srt||'cost',pw=k=>{const x=cellsOf(k);return x.d*10+x.l};let y=8;const x0=8,W=w-16;
  gx.text(`내 덱 ${n}/${DECK_N}`,x0+2,y+9,{s:17,f:'h',w:700});const gw=140,gxx=x0+W-gw;gx.rect(gxx,y,gw,18,{r:9,c:'#c5d2e5'});gx.rect(gxx+2,y+2,Math.max(14,(gw-4)*Math.min(1,cst/DECK_COST)),14,{r:7,c:cst>DECK_COST?'#ff5b6e':'#ffe169',c2:cst>DECK_COST?'#d8001f':'#f7a90a'});gx.text(`비용 ${cst} / ${DECK_COST}`,gxx+gw/2,y+9.5,{s:12,f:'h',w:700,al:.5,c:'#14213a',st:'#ffffffcc',sw:1.6});y+=26;
  const cw=(W-3*7)/4,ch=cw*HH/HW,one=Object.keys(B.deck).sort((a,b)=>CARDS[a].c-CARDS[b].c||a.localeCompare(b)).flatMap(k=>Array(B.deck[k]).fill(k));
  gx.rect(x0-4,y-4,W+8,ch*2+17,{r:12,c:'#1b2f5c',c2:'#0f1f42',b:PAL.navy,bw:2});
  for(let i=0;i<DECK_N;i++){const x=x0+(i%4)*(cw+7),Y=y+(i>>2)*(ch+7),k=one[i];if(!k){gx.rect(x+1,Y+1,cw-2,ch-2,{r:9,c:'#0a1632',b:'#4a68a5',bw:1.6});gx.text('+',x+cw/2,Y+ch/2,{s:26,f:'h',w:700,al:.5,c:'#4a68a5'});continue}
    const id='dm'+i,e=ui.spr('dk'+k+i,1,260,17,.6);gx.at(x+cw/2,Y+ch/2,{s:(ui.isDown(id)?.93:1)*e},()=>{gx.img(swingSpr(k),-cw/2,-ch/2,cw,ch);costTag(CARDS[k].c,-cw/2+2,-ch/2+2)});ui.hit(id,x,Y,cw,ch,{fn:()=>homeAct('dm',k)})}
  y+=ch*2+20;const okc=n===DECK_N&&cst<=DECK_COST;y+=ui.rich(okc?(luFull(B)?'<b class="grn">덱 완성!</b> 덱 카드를 누르면 빠져요.':'<b class="grn">스윙 카드 완성</b> · <b class="red">선수 카드에서 타순 9명을 채워 주세요.</b>'):'아래 카드를 누르면 들어가고, 덱 카드를 누르면 빠져요. 모양은 우타자 기준이고 좌타자는 좌우가 뒤집혀요.',x0,y,W,{s:12.3,c:PAL.mut})+10;
  // 추천 덱·정렬
  ui.btn('srt',x0,y,118,30,'정렬: '+{cost:'비용',power:'파워',name:'이름'}[srt],{st:'white',s:13,d:3,fn:()=>{SET.srt={cost:'power',power:'name',name:'cost'}[srt]}});ui.btn('pre',x0+128,y,92,30,'추천 덱',{st:SET.pre?'gold':'white',s:13,d:3,fn:()=>homeAct('presets')});y+=42;
  if(SET.pre){const L=[...Object.entries(BATTERS).map(([k,b])=>[b.n,()=>homeAct('bdp',k)]),['비우기',()=>homeAct('bdc')]],bw=(W-24)/4;L.forEach(([t,fn],i)=>ui.btn('pre'+i,x0+i*(bw+8),y,bw,30,t,{st:i===3?'red':'blue',s:13,d:3,fn}));y+=42}
  const list=[...BUILD_CARDS].sort(srt==='cost'?(a,b)=>CARDS[a].c-CARDS[b].c||pw(b)-pw(a):srt==='power'?(a,b)=>pw(b)-pw(a)||CARDS[a].c-CARDS[b].c:(a,b)=>CARDS[a].n.localeCompare(CARDS[b].n,'ko'));
  list.forEach((k,i)=>{const x=x0+(i%4)*(cw+7),Y=y+(i>>2)*(ch+12),m=B.deck[k]||0,id='dpl'+k,full=m>=MAX_COPY;gx.at(x+cw/2,Y+ch/2,{s:ui.isDown(id)?.93:1,a:full?.5:1},()=>{gx.rect(-cw/2+1,-ch/2+3,cw-2,ch,{r:9,c:'#050b18',soft:5,a:.35});gx.img(swingSpr(k),-cw/2,-ch/2,cw,ch);costTag(CARDS[k].c,-cw/2+2,-ch/2+2);if(m)ui.chip('×'+m,cw/2+2,-ch/2+6,{al:1,c:'#ff5b6e',c2:'#d8001f',s:13,b:'#fff'})});ui.hit(id,x,Y,cw,ch,{fn:()=>homeAct('dpl',k)})});
  return y+Math.ceil(list.length/4)*(ch+12)+8}
const costTag=(c,x,y)=>{gx.rect(x-7,y-7,24,24,{r:12,c:PAL.navy});gx.rect(x-5,y-5,20,20,{r:10,c:'#ffe169',c2:'#f7a90a'});gx.text(c,x+5,y+5.3,{s:14,f:'d',w:700,al:.5,c:'#4a2a00'})};

// ── 덱: 선수 카드(왼쪽 쌓은 타순, 오른쪽 수비 위치, 아래 목록)
function dndHit(id,g,v,x,y,w,h,draw,fn){ui.hit(id,x,y,w,h,{fn,drop:g,dv:String(v),drag:{start(){},draw(P){gx.save();gx.move(P.x/gx.S,P.y/gx.S);gx.rot(-.04);gx.fade(.94);draw();gx.restore()},end(P,ok){const t=ok&&ui.over(P.x,P.y,q=>q.drop===g&&q.dv!==String(v));if(t){SET.gsel=null;luSwap(g,v,t.dv)}}}})}
const dndOver=(g,v)=>{const P=ui.P();if(!P||P.mode!=='drag'||P.hit.drop!==g||P.hit.dv===String(v))return false;const t=ui.over(P.x,P.y,q=>q.drop===g&&q.dv!==P.hit.dv);return!!t&&t.dv===String(v)};
const dndSrc=(g,v)=>{const P=ui.P();return P&&P.mode==='drag'&&P.hit.drop===g&&P.hit.dv===String(v)};
function deckOrder(w){
  const B=myBt(),lu=lineupOf(B),lp=posOf(B),used=new Set(lu.filter(Boolean)),emp=lu.filter(k=>!k).length,x0=6,W=w-12;let y=12;
  const lw=W*.42,cw=lw-28,D=cw*.262,fx=x0+lw+13,fw=W-lw-14,fc=(fw-14)/3,fh=fc*1.4,H=Math.max(D*9+84,(fh+13)*4+4);
  // 쌓은 타순: 위에서부터 겹쳐 이름 띠만 보임
  gx.save();gx.clip(0,y-10,x0+lw+8,H-8);lu.forEach((k,i)=>{const X=x0+28,Y=y+D*i,ov=dndOver('ord',i),sx=ov?6:0;
    if(k&&!dndSrc('ord',i))drawPCard(k,X+sx,Y,cw,{on:ov,sh:0});else{gx.rect(X+sx,Y,cw,cw*1.4,{r:8,c:'#e3eaf4',b:ov?PAL.gold:'#9fb0c9',bw:2});gx.text(k?'':'비어 있음',X+cw/2,Y+D*.5,{s:12,f:'h',w:700,al:.5,c:'#8494ad'})}
    gx.rect(x0,Y+D*.1,23,D*.78,{r:7,c:PAL.navy});gx.rect(x0+1.5,Y+D*.1+1.5,20,D*.78-3,{r:5.5,c:'#3d97ff',c2:'#0b56c2'});gx.text(i+1,x0+11.5,Y+D*.5,{s:14,f:'d',w:700,al:.5,c:'#fff'});
    dndHit('ord'+i,'ord',i,x0,Y,lw,i===8?D*1.6:D,()=>{if(k)drawPCard(k,-cw/2,-D/2,cw)},k?()=>homeAct('pdet',k):undefined)});gx.restore();
  {const X=x0+20,Y=y+D*9.02,h=H-D*9.02,PW=lw-14;gx.rect(X-2,Y-2,PW+4,h+4,{r:13,c:PAL.navy});gx.rect(X,Y,PW,h,{r:11,c:'#3d5a92',c2:'#16254a'});gx.rect(X+6,Y+6,PW-12,h-12,{r:7,c:'#ffffff00',b:'#ffffff55',bw:1.3});gx.rect(X+PW/2-13,Y-15,26,26,{r:13,c:'#e6edf8',b:PAL.navy,bw:2});gx.rect(X+PW/2-17,Y-18,34,16,{c:'#00000000'});gx.text('타순',X+PW/2,Y+h*.42,{s:20,f:'d',w:700,al:.5,c:'#fff',k:.16});gx.text(emp?`빈칸 ${emp}`:'9명 완성',X+PW/2,Y+h*.72,{s:12.5,f:'h',w:700,al:.5,c:emp?'#ff9d93':'#8fe8b4'})}
  // 수비 위치
  gx.rect(fx-6,y-7,fw+12,H+10,{r:12,c:'#57b560',c2:'#3b8f49',b:PAL.navy,bw:2});gx.rect(fx-3,y-4,fw+6,H+4,{r:10,c:'#ffffff00',b:'#ffffff55',bw:1.4});
  ['LF','CF','RF','SS',null,'2B','3B','C','1B','DH'].forEach((p,i)=>{const c=i===9?1:i%3,r=i===9?3:i/3|0,X=fx+c*(fc+7),Y=y+r*(fh+13),pos=(t,yy,col)=>{const pw=Math.max(24,gx.tw(t,{s:11,f:'h',w:700})+10);gx.rect(X+fc/2-pw/2-1.4,yy-1.4,pw+2.8,18.8,{r:7,c:PAL.navy});gx.rect(X+fc/2-pw/2,yy,pw,16,{r:5.6,c:'#fff'});gx.text(t,X+fc/2,yy+8.3,{s:11,f:'h',w:700,al:.5,c:col})};
    if(!p){drawBack(X,Y,fc);pos('투수',Y+fh-9,PAL.blue);return}const ix=lp.indexOf(p),k=lu[ix],on=SET.gsel===p||dndOver('pos',p);
    if(k&&!dndSrc('pos',p))drawPCard(k,X,Y,fc,{on,sh:0});else gx.rect(X,Y,fc,fh,{r:7,c:'#ffffff55',b:on?PAL.gold:'#ffffffaa',bw:2});pos(p,Y+fc*.255,PAL.red);
    dndHit('pos'+p,'pos',p,X,Y,fc,fh,()=>{if(k)drawPCard(k,-fc/2,-fh/2,fc)},()=>homeAct('gsel',p))});
  y+=H+12;y+=ui.rich('카드를 누르면 특성과 필살기를 볼 수 있어요. 타순은 끌어다 놓아 바꾸고, 수비 위치는 두 칸을 차례로 누르거나 끌어다 놓아요.'+(emp?` <b class="red">빈 타순이 ${emp}칸 있어요. 9명을 모두 채워야 경기를 할 수 있어요.</b>`:''),x0,y,W,{s:12,c:PAL.mut})+8;
  // 목록 거르기
  const pc=SET.pcls||'all',pb=SET.pbat||'all',ps=SET.psrt||'no',f=[['all','전체'],...Object.entries(CLS).map(([k,C])=>[k,C.n])],bw=(W-4*5)/5;
  f.forEach(([k,t],i)=>{const on=k===pc,x=x0+i*(bw+5);gx.rect(x-1.5,y-1.5,bw+3,33,{r:10,c:PAL.navy});gx.rect(x,y,bw,30,{r:8.5,c:k==='all'?(on?'#46608f':'#fff'):on?lighten(RCOL[k],.2):'#fff',c2:k==='all'?(on?'#22355c':'#dde7f5'):on?RCOL[k]:'#dde7f5'});gx.text(t,x+bw/2,y+15.5,{s:13,f:'h',w:700,al:.5,c:on?'#fff':k==='all'?PAL.ink:darken(RCOL[k],.2)});ui.hit('pcls'+k,x,y-2,bw,34,{fn:()=>{SET.pcls=k}})});y+=42;
  ui.btn('pbat',x0,y,108,28,'타석: '+{all:'전체',좌:'좌타',우:'우타'}[pb],{s:12.5,d:3,fn:()=>{SET.pbat={all:'좌',좌:'우',우:'all'}[pb]}});ui.btn('psrt',x0+118,y,124,28,'정렬: '+{no:'기본',name:'이름',use:'타순 먼저'}[ps],{s:12.5,d:3,fn:()=>{SET.psrt={no:'name',name:'use',use:'no'}[ps]}});y+=42;
  const nm=(a,b)=>PLAYERS[a].n.localeCompare(PLAYERS[b].n,'ko'),pks=Object.keys(PLAYERS).filter(k=>(pc==='all'||PLAYERS[k].c===pc)&&(pb==='all'||PLAYERS[k].bat===pb)).sort(ps==='name'?nm:ps==='use'?(a,b)=>(used.has(a)?lu.indexOf(a):99)-(used.has(b)?lu.indexOf(b):99)||a.localeCompare(b):(a,b)=>a.localeCompare(b));
  const g=12,c3=(W-2*g-8)/3,h3=c3*1.4;pks.forEach((k,i)=>{const X=x0+4+(i%3)*(c3+g),Y=y+(i/3|0)*(h3+15),id='pd'+k,u=used.has(k);if(gx.seen(X-8,Y-8,c3+16,h3+20))gx.at(X+c3/2,Y+h3/2,{s:ui.isDown(id)?.95:1},()=>{drawPCard(k,-c3/2,-h3/2,c3,{dim:u});if(u)ui.chip(`${lu.indexOf(k)+1}번 타자`,0,-6,{al:.5,c:'#3d97ff',c2:'#0b56c2',b:'#fff',s:13})});ui.hit(id,X,Y,c3,h3,{fn:()=>homeAct('pdet',k)})});
  y+=Math.ceil(pks.length/3)*(h3+15)+4;if(!pks.length)y+=ui.rich('조건에 맞는 선수가 없어요.',x0,y,W,{al:.5,c:PAL.mut})+20;
  const q=ui.flow(x0+2,y,W-4);q.div('역할군');for(const[c,C]of Object.entries(CLS)){const h=ui.richH(`타격: ${kwFmt(C.bat)}<br>수비: ${C.def}`,W-84,{s:12.5})+14;gx.rect(q.x,q.y,q.w,h,{r:10,c:'#fff',b:RCOL[c],bw:1.6});ui.chip(C.n,q.x+10,q.y+h/2,{c:RCOL[c],s:12.5,r:6});ui.rich(`타격: ${kwFmt(C.bat)}<br>수비: ${C.def}`,q.x+68,q.y+7,W-84,{s:12.5});q.y+=h+7}
  return q.y+10}

// ── 덱: 투수
const pcFlow=(f,k)=>{const Q=PCARDS[k];gx.text(Q.n,f.x+2,f.y+12,{s:23,f:'d',w:700,k:.16});gx.text(Q.hand==='L'?'좌투':'우투',f.x+12+gx.tw(Q.n,{s:23,f:'d',w:700}),f.y+14,{s:13,f:'h',w:700,c:PAL.mut});f.y+=30;f.p(`<b class="blue">특성 [${Q.tr}]</b> ${kwFmt(Q.td)}`,{s:12.8});f.p(`<b class="red">필살기 [${Q.sp}]</b> ${kwFmt(Q.sd)}`,{s:12.8});f.p(`어울리는 덱: ${Q.ex}`,{s:12,c:PAL.mut})};
function deckPit(w){
  const B=myP(),pk=pcKey(B),x0=8,W=w-16,cw=124;let y=14;const dn=ui.isDown('pcs');gx.at(x0+4+cw/2,y+cw*.7,{s:dn?.96:1},()=>drawPCard(pk,-cw/2,-cw*.7,cw));ui.hit('pcs',x0,y,cw+8,cw*1.4,{fn:()=>homeAct('pcs')});
  const f=ui.flow(x0+cw+18,y-2,W-cw-20);pcFlow(f,pk);ui.btn('pcsb',x0+4,y+cw*1.4+13,cw,30,'투수 교체',{st:'blue',s:14,d:3,icon:(x,y,s,c)=>drawIcon('swap',x,y,16,c,2.6),fn:()=>homeAct('pcs')});y=Math.max(f.y,y+cw*1.4+54)+2;
  const tot=B.pit.reduce((a,k)=>a+(B.pdeck[k]||0),0),q=ui.flow(x0,y,W);q.div('구종 덱');y=q.y;gx.text(`구종 ${B.pit.length}/${NPIT}`,x0+2,y+8,{s:16,f:'h',w:700});gx.text(`${tot} / ${PDECK_N}장`,x0+W,y+8,{s:16,f:'h',w:700,al:1,c:tot===PDECK_N?PAL.ok:PAL.red});y+=24;
  B.pit.forEach(k=>{const n=B.pdeck[k],P=PITCHES[k],hc=[0,'#ff5a6b','#ffa21e','#4aa8ff'][P.t];gx.rect(x0,y,W,44,{r:12,c:'#fff',c2:'#eaf0f9',b:'#b5c4da',bw:1.5});gx.rect(x0,y,7,44,{r:3.5,c:hc});gx.text(P.n,x0+18,y+15,{s:15.5,f:'h',w:700});gx.text(`${SPD[P.t]} · ${mv(baseMv(k,B.hand))}`,x0+18,y+32,{s:11.5,c:PAL.mut});
    for(let i=0;i<PMAX;i++){gx.rect(x0+122+i*15,y+11,11,22,{r:3,c:i<n?hc:'#cfdae9',b:PAL.navy,bw:1.2})}
    const X=x0+W;ui.btn('pm'+k,X-116,y+8,34,26,'−',{s:19,d:3,r:8,off:n<=PMIN,fn:()=>homeAct('pm',k)});gx.text(n,X-64,y+22,{s:19,f:'d',w:700,al:.5});ui.btn('pp'+k,X-46,y+8,34,26,'+',{st:'blue',s:19,d:3,r:8,off:n>=PMAX||tot>=PDECK_N,fn:()=>homeAct('pp',k)});y+=51});
  y+=ui.rich(pdOk(B.pit,B.pdeck)?'<b class="grn">투수 구종 덱 완성!</b>':'<b class="red">구종 3~4개, 덱 10장을 맞춰 주세요.</b>',x0+2,y,W,{s:13})+2;
  const r=ui.flow(x0,y,W);r.div('구종 고르기');r.p('흰 점은 타자에게 보이는 곳, 빨간 점은 실제 도착하는 곳이에요. 많이 넣은 구종일수록 자주 손에 들어오지만, 타자도 노리기 쉬워요.',{s:12,c:PAL.mut});y=r.y;
  let x=x0;PITCHERS.forEach((p,i)=>{const bw=gx.tw(p.n,{s:12.5,f:'h',w:700})+22;if(x+bw>x0+W){x=x0;y+=39}ui.btn('bpp'+i,x,y,bw,27,p.n,{s:12.5,d:3,r:9,fn:()=>homeAct('bpp',i)});x+=bw+8});y+=44;
  const c4=(W-21)/4,h4=c4*HH/HW;Object.keys(PITCHES).forEach((k,i)=>{const X=x0+(i%4)*(c4+7),Y=y+(i>>2)*(h4+12),on=B.pit.includes(k),off=!on&&B.pit.length>=NPIT,id='bp'+k;gx.at(X+c4/2,Y+h4/2,{s:ui.isDown(id)?.93:1,a:off?.4:1},()=>{if(on)gx.rect(-c4/2-3.5,-h4/2-3.5,c4+7,h4+7,{r:12,c:PAL.navy,b:PAL.gold,bw:3});gx.img(pitchSpr(k,baseMv(k,B.hand),B.hand),-c4/2,-h4/2,c4,h4);if(on)ui.chip('×'+B.pdeck[k],c4/2+3,-h4/2+4,{al:1,c:'#ff5b6e',c2:'#d8001f',s:13,b:'#fff'})});ui.hit(id,X,Y,c4,h4,{fn:off?()=>ui.toast(`구종은 ${NPIT}개까지예요. 먼저 하나를 빼 주세요.`):()=>homeAct('bp',k)})});
  return y+3*(h4+12)+10}

// ── 창들
let RULES=null;
function rulesFlow(f){
  if(!RULES){RULES=[];const inl=n=>[...n.childNodes].map(c=>c.nodeType===3?esc(c.nodeValue):c.tagName==='B'?`<b>${inl(c)}</b>`:inl(c)).join('');
    const walk=n=>{for(const c of n.children){const t=c.tagName;if(t==='H3')RULES.push(['h',c.textContent]);else if(t==='LI')RULES.push(['li',kwFmt(inl(c))]);else if(t==='P')RULES.push(['p',inl(c)]);else if(t==='TABLE')RULES.push(['t',[...c.querySelectorAll('tr')].map(r=>[...r.children].flatMap(d=>[inl(d),...Array((d.colSpan||1)-1).fill('')]))]);else if(c.id==='pTab')RULES.push(['t',[['구종','구속','보이는 위치 → 실제 도착'],...Object.values(PITCHES).map(P=>[P.n,SPD[P.t],mv(P)])]]);else if(c.id==='cTab')RULES.push(['c']);else walk(c)}};walk($('rulesSrc').content)}
  for(const[k,v]of RULES){if(k==='h'){f.gap(6);f.h(v)}else if(k==='li')f.li(v);else if(k==='p')f.muted(v);else if(k==='t'){const n=v[0].length;f.table(v[0].map((t,i)=>[t,n===4?(i?1.1:.8):1]),v.slice(1))}else f.table([['카드',1.3],['모양',1],['비용',.6,1]],Object.keys(CARDS).map(c=>[CARDS[c].n,[34,(x,y)=>drawMini(c,x,y,34)],String(CARDS[c].c)]))}}
function drawModals(){
  const x=()=>homeAct('close'),m=SET.modal;
  if(SET.step==='wait'){const P=NET.peer&&NET.peer.presence,rd=P&&P.ready;
    modal('wait','대기실',f=>{f.p('방 코드',{al:.5,c:PAL.mut,s:13});gx.rect(f.x+40,f.y,f.w-80,62,{r:14,c:'#1b2f5c',c2:'#0c1a38',b:PAL.gold,bw:2.4});gx.text(String(NET.code||'').toUpperCase().split('').join(' '),f.x+f.w/2,f.y+32,{s:38,f:'d',w:700,al:.5,c:'#fff',c2:'#ffe169'});f.y+=74;f.p(`친구에게 이 코드를 알려 주세요. 나는 <b>${TEAM[NET.me]}</b>팀이에요.`,{al:.5});
      const pl=(t,on)=>{gx.rect(f.x,f.y,f.w,40,{r:11,c:'#fff',b:on?'#35cf87':'#c0cee2',bw:1.8});gx.rect(f.x+14,f.y+14,12,12,{r:6,c:on?'#12a05f':'#b4c0d2'});gx.text(t,f.x+36,f.y+20.5,{s:14,f:'h',w:700});f.y+=47};pl('나 · 준비 완료',1);pl('상대 · '+(!P?'아직 안 들어왔어요':rd?'준비 완료':'준비 중'),!!P);
      const a=gx.t*4;for(let i=0;i<3;i++)gx.rect(f.x+f.w/2-18+i*14,f.y+8-Math.max(0,Math.sin(a-i*.7))*7,8,8,{r:4,c:PAL.blue});f.y+=22;f.p(!P?'상대를 기다리는 중…':rd?'곧 시작해요…':'상대가 준비되면 바로 시작해요',{al:.5});f.p(`연결 상태: ${NET.room&&NET.room.connected&&NET.room.connected()?'연결됨':'연결 중'}`,{al:.5,s:12,c:PAL.mut})},{btns:[['나가기','red',()=>homeAct('leave')]]});return}
  if(m==='mis')modal('mis','미션',f=>{[['AI 대전 1승',0,1],['안타 5개',0,5],['삼진 3개 잡기',0,3]].forEach(([a,v,n])=>{gx.rect(f.x,f.y,f.w,52,{r:12,c:'#fff',b:'#b8c6dc',bw:1.5});gx.text(a,f.x+14,f.y+17,{s:15,f:'h',w:700});gx.rect(f.x+14,f.y+33,f.w-90,8,{r:4,c:'#c5d2e5'});gx.text(`${v} / ${n}`,f.x+f.w-14,f.y+26,{s:16,f:'h',w:700,al:1,c:PAL.blue});f.y+=60});f.muted('미션 진행과 보상은 준비 중이에요.')},{close:x,btns:[['닫기','white',x]]});
  else if(m==='rules')modal('rules','게임 규칙',f=>rulesFlow(f),{close:x,w:376});
  else if(m==='reset')modal('reset','덱 초기화',f=>{f.p(`지금 고른 투수 덱(<b>${esc(myP().name)}</b>)과 타자 덱(<b>${esc(myBt().name)}</b>)을 기본값으로 되돌릴까요?`,{s:14.5});f.p('<b class="red">되돌릴 수 없어요.</b>')},{close:x,c1:'#ff5b6e',c2:'#d8001f',dk:'#86000f',btns:[['취소','white',x],['초기화','red',()=>homeAct('resetdeck')]]});
  else if(m==='deck'){const kd=SET.mk==='b'?'b':'p',D=decks(),cur=D[kd+'cur'],ok=kd==='p'?pOk:bOk;modal('deck',(kd==='p'?'투수':'타자')+' 덱 선택',f=>{D[kd].forEach((d,i)=>{const on=i===cur,id='pk'+i,y=f.y;gx.at(f.x+f.w/2,y+30,{s:ui.isDown(id)?.97:1},()=>{gx.move(-f.w/2,-30);gx.rect(-2,-2,f.w+4,66,{r:14,c:PAL.navy});gx.rect(0,3,f.w,58,{r:12,c:on?'#c98500':'#aebfd8'});gx.rect(0,0,f.w,57,{r:12,c:on?'#fff3c0':'#ffffff',c2:on?'#ffdc6a':'#e6edf8'});const k=kd==='p'?pcKey(d):lineupOf(d).find(Boolean);if(k)drawPCard(k,8,5,33,{sh:0});gx.text(d.name,52,18,{s:15.5,f:'h',w:700,max:f.w-120});gx.text(kd==='p'?`${PCARDS[pcKey(d)].n} · ${d.pit.map(q=>PITCHES[q].n).join(' · ')||'구종 없음'}`:Object.keys(d.deck).map(q=>CARDS[q].n).join(' · ')||'카드 없음',52,39,{s:11.5,c:PAL.mut,max:f.w-66});if(!ok(d))ui.chip('미완성',f.w-8,16,{al:1,c:PAL.red,s:10.5})});ui.hit(id,f.x,y,f.w,60,{fn:()=>homeAct('pickdeck',i)});f.y+=70})},{close:x,btns:[['덱 편집','blue',()=>homeAct('editdeck')],['확인','gold',x]]})}
  else if(m==='pdet'&&PLAYERS[SET.pk]){const k=SET.pk,P=PLAYERS[k],C=CLS[P.c],lu=lineupOf(myBt()),i=lu.indexOf(k),full=lu.every(Boolean);
    modal('pdet','',f=>{const cw=132,y=f.y+4;drawPCard(k,f.x+4,y,cw);const X=f.x+cw+20;gx.text(P.n,X,y+20,{s:30,f:'d',w:700,k:.16,max:f.w-cw-30});ui.chip(C.n,X,y+52,{c:RCOL[P.c],s:13.5,r:7});gx.text(P.bat+'타'+(pX(k)==='twin'?' (스위치 히터)':''),X,y+78,{s:14,f:'h',w:700,c:PAL.mut});if(i>=0){ui.chip(`${i+1}번 타자 · ${posOf(myBt())[i]}`,X,y+106,{c:'#3d97ff',c2:'#0b56c2',s:13})}f.y=y+cw*1.4+12;
      const sec=(t,mk,c)=>{const h=ui.richH(mk,f.w-24,{s:13.2})+34;gx.rect(f.x,f.y,f.w,h,{r:12,c:'#fff',b:'#c0cee2',bw:1.4});gx.rect(f.x,f.y+8,4,14,{r:2,c});gx.text(t,f.x+12,f.y+16,{s:14.5,f:'h',w:700,c});ui.rich(mk,f.x+12,f.y+28,f.w-24,{s:13.2});f.y+=h+8};
      sec(`역할군 [${C.n}]`,`타격: ${kwFmt(C.bat)}<br>수비: ${C.def}`,darken(RCOL[P.c],.1));sec(`특성 [${P.tr}]`,kwFmt(P.td),PAL.blue);sec(`필살기 [${P.sp}]`,kwFmt(P.sd),PAL.red);kwLines(f,C.bat+' '+P.td+' '+P.sd)},{title:0,close:x,btns:[['닫기','white',x],i>=0?['타순에서 빼기','red',()=>homeAct('ladd',k)]:[full?'타순이 가득 참':'타순에 넣기','blue',()=>homeAct('ladd',k),full]]})}
  else if(m==='pcs'){const cur=pcKey(myP()),k=PCARDS[SET.pcv]?SET.pcv:cur;modal('pcs','투수 교체',f=>{const g=9,cw=(f.w-3*g)/4,h=cw*1.4;Object.keys(PCARDS).forEach((q,i)=>{const X=f.x+(i%4)*(cw+g),Y=f.y+4+(i>>2)*(h+13),e=ui.spr('pcs'+q,q===k?1.06:1);gx.at(X+cw/2,Y+h/2,{s:e},()=>{drawPCard(q,-cw/2,-h/2,cw,{on:q===k});if(q===cur)ui.chip('사용 중',0,-4,{al:.5,c:'#3d97ff',c2:'#0b56c2',b:'#fff',s:11})});ui.hit('pcv'+q,X,Y,cw,h,{fn:()=>homeAct('pcv',q)})});f.y+=(h+13)*2+14;const y=f.y;pcFlow(f,k);f.y=Math.max(f.y,y+168)},{close:x,btns:[['닫기','white',x],[k===cur?'지금 투수':'이 투수로 교체','blue',()=>homeAct('ppk',k),k===cur]]})}
  else if(m==='mode'){const ai=SET.mode==='ai',busy=NET.status==='busy';modal('mode','게임 모드',f=>{const q=(f.w-12)/2;[['ai','AI 대전','AI와 한 경기'],['online','실시간 대전','방 코드로 친구와']].forEach(([v,n,d],i)=>ui.btn('md'+v,f.x+i*(q+12),f.y,q,58,n,{st:SET.mode===v?'blue':'white',on:SET.mode===v,sub:d,s:17,fn:()=>homeAct('mode',v)}));f.y+=78;
      if(ai){f.h('내 팀');ui.seg('side',f.x,f.y,f.w,36,[['away','▲ 원정'],['rand','무작위'],['home','▼ 홈']],SET.side,v=>homeAct('side',v));f.y+=48;f.muted('원정은 초에 먼저 공격, 홈은 말에 공격해요. 경기는 3이닝이에요.')}
      else{f.h('방 만들기');f.muted('방장은 원정팀이에요. 경기는 3이닝이에요.');ui.btn('host',f.x,f.y,f.w,42,'방 만들기',{st:'gold',s:16,off:busy,fn:()=>homeAct('host')});f.y+=58;f.h('코드로 입장');f.muted('친구가 알려준 4글자 코드를 넣으세요. 입장하면 홈팀이에요.');const cw=f.w*.56;ui.field('code',f.x,f.y,cw,44,{get:()=>SET.code||'',set:v=>{SET.code=v.replace(/[^a-zA-Z0-9]/g,'').toLowerCase().slice(0,4)},max:4,sync:1,s:24,ph:'k7m2',enter:()=>homeAct('join')});ui.btn('join',f.x+cw+10,f.y,f.w-cw-10,42,'입장',{st:'blue',s:16,off:busy,fn:()=>homeAct('join')});f.y+=60;
        if(!(window.claude&&window.claude.use))f.p('<b class="red">와이파이를 권장해요.</b> 모바일 데이터에서는 두 폰이 서로 연결되지 않을 수 있어요.',{s:12});if(busy)f.p('<b class="blue">연결하는 중…</b>');f.muted('내 덱으로 바로 들어가요. 경기 중에 새로고침하거나 나가면 그 경기는 이어갈 수 없어요.')}},{close:x,btns:[['확인','gold',x]]})}}
const kwLines=(f,s)=>{for(const k of new Set([...s.matchAll(KW_RE)].map(m=>m[1])))f.p(`<b class="kw">${k}</b> ${KW[k]}`,{s:11.8,c:PAL.mut,g:3})};

// ── 누르면 하는 일(저장·상태 바꾸기)
function homeAct(a,v){
  const B=my(),P=myP(),T=myBt(),kd=(SET.dk||'bat')==='pit'?'p':'b';ui.inval();
  if(a==='close'){SET.modal=null}
  else if(a==='tab'){if(SET.tab!==v)SFX.tab();SET.tab=v;SET.modal=null}
  else if(a==='mispanel')SET.modal='mis';
  else if(a==='modepanel')SET.modal='mode';
  else if(a==='online'){SET.mode='online';SET.modal='mode';saveSet()}
  else if(a==='mode'){SET.mode=v;saveSet()}
  else if(a==='rules')SET.modal='rules';
  else if(a==='side'){SET.side=v;saveSet()}
  else if(a==='dk')SET.dk=v;
  else if(a==='presets')SET.pre=!SET.pre;
  else if(a==='pcs'){SET.modal='pcs';SET.pcv=null}
  else if(a==='pcv'&&PCARDS[v])SET.pcv=v;
  else if(a==='ppk'&&PCARDS[v]){P.pk=v;P.hand=PCARDS[v].hand;saveMy();SET.modal=null}
  else if(a==='skin'){const S=SKINS[v];
    // 처음 누르면 구매하고 바로 적용, 가진 스킨은 적용, 적용 중인 스킨은 해제. 한 번에 하나만 적용
    if(S&&SKIN.on===v){SKIN.on=null;SET.msg=`[${S.n}] 해제했어요.`}else if(S){if(SKIN.own.includes(v)){SKIN.on=v;SET.msg=`[${S.n}] 적용했어요.`}else if(PROF.dia<S.price)SET.msg='다이아가 부족해요.';else{PROF.dia-=S.price;SKIN.own.push(v);SKIN.on=v;SET.msg=`[${S.n}] 받았어요. 바로 적용했어요.`}}skinSave()}
  else if(a==='bv'){SET.bv=v;SET.gsel=null}
  else if(a==='pdet'){SET.modal='pdet';SET.pk=v}
  else if(a==='ladd'){const lu=[...lineupOf(T)],j=lu.indexOf(v);SET.modal=null;if(j>=0)lu[j]=null;else{const i=lu.findIndex(k=>!k);if(i<0)SET.msg='타순이 가득 찼어요. 먼저 한 명을 빼 주세요.';else lu[i]=v}T.lineup=lu;saveMy()}
  else if(a==='gsel'){if(!SET.gsel||SET.gsel===v)SET.gsel=SET.gsel===v?null:v;else{luSwap('pos',SET.gsel,v);SET.gsel=null}}
  else if(a==='resetdeck'){const z=blank();Object.assign(P,pPart(z,P.name));Object.assign(T,bPart(z,T.name));saveMy();SET.modal=null;SET.msg='덱을 기본값으로 되돌렸어요.'}
  else if(a==='auto'){try{localStorage.setItem('sbb-auto',autoOn()?'0':'1')}catch(e){}}
  else if(a==='sfx')sndSet(a);
  else if(a==='stlkeep'){PREF.stealKeep=!PREF.stealKeep;try{localStorage.setItem('sbb-stlkeep',PREF.stealKeep?'1':'0')}catch(e){}}
  else if(a==='lefty'){PREF.lefty=!PREF.lefty;try{localStorage.setItem('sbb-lefty',PREF.lefty?'1':'0')}catch(e){}}
  else if(a==='theme'){const d=THEME()!=='dark';if(d)document.documentElement.dataset.theme='dark';else delete document.documentElement.dataset.theme;try{localStorage.setItem('sbb-theme',d?'dark':'light')}catch(e){}}
  else if(a==='slot'){decks()[kd+'cur']=+v;saveMy()}
  else if(a==='pickdeck'){decks()[(SET.mk==='b'?'b':'p')+'cur']=+v;saveMy();SET.modal=null}
  else if(a==='deckpanel'){SET.modal='deck';SET.mk=v==='b'?'b':'p'}
  else if(a==='editdeck'){SET.tab='deck';SET.dk=SET.mk==='b'?'bat':'pit';SET.modal=null}
  else if(a==='playball'){SFX.playball();
    // 미완성이면 덱 화면으로: 투수 덱 → 스윙 카드 → 선수 카드(타순) 순서로 문제 있는 곳을 보여 줌
    if(!buildOk(B)){SET.tab='deck';SET.dk=pOk(P)?'bat':'pit';if(pOk(P))SET.bv=!bOk({...T,lineup:null})?'cards':!luFull(T)?'order':SET.bv;SET.msg='덱을 먼저 완성해 주세요.'}
    else if(SET.mode==='online')SET.modal='mode';
    else{SET.modal=null;APP.wipe(()=>newGame('ai',GAME_INN,[my(),randB()]));return}}
  else if(a==='leave'){netLeave();SET.step='home';SET.modal='mode'}
  else if(a==='host'){if(!buildOk(B))SET.msg='먼저 덱을 완성해 주세요.';else{netEnter(Array.from({length:4},()=>'abcdefghjkmnpqrstuvwxyz23456789'[Math.random()*31|0]).join(''),0);return}}
  else if(a==='join'){const c=(SET.code||'').trim().toLowerCase();if(!buildOk(B))SET.msg='먼저 덱을 완성해 주세요.';else if(!/^[a-z0-9]{4}$/.test(c))SET.msg='코드는 영문·숫자 4글자예요.';else{ui.blur();netEnter(c,1);return}}
  else if(a==='bp'){if(P.pit.includes(v)){P.pit=P.pit.filter(x=>x!==v);delete P.pdeck[v];if(P.pit.length>=NMIN)P.pdeck=evenPD(P.pit)}else if(P.pit.length<NPIT){P.pit=[...P.pit,v];if(P.pit.length>=NMIN)P.pdeck=evenPD(P.pit);else P.pdeck[v]=PMIN}saveMy()}
  else if(a==='bpp'){P.pit=[...PITCHERS[+v].p];P.pdeck=presetPD(PITCHERS[+v]);saveMy()}
  else if(a==='pm'&&P.pdeck[v]>PMIN){P.pdeck[v]--;saveMy()}
  else if(a==='pp'&&P.pdeck[v]<PMAX&&P.pit.reduce((x,k)=>x+P.pdeck[k],0)<PDECK_N){P.pdeck[v]++;saveMy()}
  else if(a==='bdp'){T.deck={...BATTERS[v].d};saveMy()}
  else if(a==='bdc'){T.deck={};saveMy()}
  else if(a==='dpl'){const m=T.deck[v]||0;if(m>=MAX_COPY)SET.msg=`같은 카드는 ${MAX_COPY}장까지예요.`;else if(deckN(T.deck)>=DECK_N)SET.msg=`덱이 가득 찼어요(${DECK_N}장). 위에서 빼고 넣으세요.`;else if(deckC(T.deck)+CARDS[v].c>DECK_COST)SET.msg=`비용이 넘쳐요(${DECK_COST}까지).`;else{T.deck[v]=m+1;saveMy();sfxFile('slide')}}
  else if(a==='dm'){T.deck[v]--;if(!T.deck[v])delete T.deck[v];saveMy();sfxFile('slide')}
  render()}
