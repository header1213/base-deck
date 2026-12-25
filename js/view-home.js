// 메인 화면(상점·덱·플레이·친구/기록·설정)과 창들. 모두 gfx/ui로 그림. 누르면 homeAct()로 상태를 바꿈
const TABS=[['shop','상점'],['deck','덱'],['play','플레이'],['soc','친구·기록'],['set','설정']];
const tabIx=k=>Math.max(0,TABS.findIndex(([x])=>x===k));
const ICON={shop:'M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8zM9 8V6a3 3 0 0 1 6 0v2',deck:'M6 5h7a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM9 3h9a2 2 0 0 1 2 2v13',play:'M20.5 12a8.5 8.5 0 1 1-17 0a8.5 8.5 0 0 1 17 0zM7.5 5.5c2.2 3.6 2.2 9.4 0 13M16.5 5.5c-2.2 3.6-2.2 9.4 0 13',soc:'M12.2 9a3.2 3.2 0 1 1-6.4 0a3.2 3.2 0 0 1 6.4 0zM3.5 19c.6-3 2.9-4.6 5.5-4.6s4.9 1.6 5.5 4.6M19.4 8a2.4 2.4 0 1 1-4.8 0a2.4 2.4 0 0 1 4.8 0zM15.5 13.6c2.6-.4 4.6 1.2 5 4',set:'M15.4 12a3.4 3.4 0 1 1-6.8 0a3.4 3.4 0 0 1 6.8 0zM12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M5.5 18.5l2.1-2.1M16.4 7.6l2.1-2.1',pen:'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',x:'M6 6l12 12M18 6L6 18',exit:'M14 4H6v16h8M10 12h10M16 8l4 4-4 4',info:'M5 6h14M5 12h14M5 18h9',replay:'M5 12a7 7 0 1 0 2.4-5.3M7 3v4h4',swap:'M4 8h14l-4-4M20 16H6l4 4'};
const drawIcon=(k,x,y,s,c=PAL.ink,w=1.8)=>gx.img(gx.sprite('ic'+k+c+w,24,24,g=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.stroke(new Path2D(ICON[k]))},{q:s/24*1.2}),x-s/2,y-s/2,s,s);
const coin=(x,y,r,dia)=>gx.img(gx.sprite('coin'+(dia?1:0),24,24,g=>{if(dia){g.fillStyle=lg(g,4,4,20,20,'#a6f0ff','#4aa8ff');g.translate(12,12);g.rotate(Math.PI/4);rr(g,-7.5,-7.5,15,15,3);g.fill()}else{const q=g.createRadialGradient(8.5,8.5,1,12,12,11);q.addColorStop(0,'#ffe680');q.addColorStop(1,'#c99a06');g.fillStyle=q;g.beginPath();g.arc(12,12,11,0,7);g.fill()}}),x-r,y-r,r*2,r*2);

// ── 창: 뒤를 어둡게 하고 가운데 판. 내용 높이에 맞춰 크기가 정해지고 넘치면 스크롤
const MH={};
function modal(id,title,body,o={}){
  const{VW,VH}=APP,e=ui.age('m:'+id,.24),k=ease(e/.2),w=Math.min(o.w||358,VW-24),btn=o.btns?64:12,hd=title?46:10,ch=MH[id]||200,h=Math.min(VH-40,ch+hd+btn),x=(VW-w)/2,y=(VH-h)/2;
  gx.rect(0,0,VW,VH,{c:PAL.dk?'#040810':'#14213a',a:(PAL.dk?.7:.45)*k});ui.hit('m#'+id,0,0,VW,VH,{block:1,mute:1,fn:o.close});
  gx.at(VW/2,VH/2,{s:.96+.04*k,a:k},()=>{gx.move(-VW/2,-VH/2);ui.panel(x,y,w,h,'bg',{r:14,soft:20});ui.hit('mb#'+id,x,y,w,h,{});
    if(title)gx.text(title,x+16,y+26,{s:20,f:'h',w:700});
    ui.scroll('ms:'+id,x+4,y+hd-4,w-8,h-hd-btn+6,W=>{const f=ui.flow(12,6,W-24);body(f);MH[id]=f.y+4;return f.y+4});
    if(o.close)xBtn('mx:'+id,x+w-22,y+24,o.close);
    if(o.btns){const n=o.btns.length,gap=8,bw=(w-32-gap*(n-1))/n;o.btns.forEach((b,i)=>ui.btn('mb:'+id+i,x+16+i*(bw+gap),y+h-57,bw,42,b[0],{st:b[1]||'white',fn:b[2],off:b[3],s:15}))}})}
const xBtn=(id,x,y,fn)=>{if(ui.isDown(id))gx.rect(x-16,y-16,32,32,{r:8,c:PAL.pan2});drawIcon('x',x,y,19,PAL.mut,2);ui.hit(id,x-20,y-20,40,40,{fn})};
// 흰 줄 단추(목록 한 줄)
const rowBox=(id,x,y,w,h,o={})=>{const dn=id&&ui.isDown(id);gx.rect(x,y,w,h,{r:10,c:o.on?PAL.sel:dn?PAL.pan2:PAL.pan,b:o.on?PAL.acc:PAL.line,bw:o.on?2:1})};

function drawHome(){
  const{VW,VH}=APP,tab=SET.tab||'play',ti=tabIx(tab),top=50,nav=70+APP.sb;gx.rect(0,0,VW,VH,{c:PAL.bg});
  const pos=ui.a('tabpos',ti+(APP.sw||0),APP.sw?60:15);
  TABS.forEach(([k],i)=>{const d=i-pos;if(Math.abs(d)>=.999)return;gx.save();gx.move(d*VW,0);TAB_DRAW[k](top,VH-nav,VW,VH);gx.restore()});
  // 옆으로 밀어 탭 바꾸기
  ui.swipe=null;if(!SET.modal&&SET.step!=='wait')ui.swipe={move(dx){const e=(dx>0&&ti===0)||(dx<0&&ti===TABS.length-1);APP.sw=-(e?dx/3:dx)/VW},end(dx,v){const go=Math.abs(dx)>VW*.2||Math.abs(v)>420,j=ti+(dx<0?1:-1);APP.sw=0;if(go&&j>=0&&j<TABS.length)homeAct('tab',TABS[j][0])}};
  // 위: 재화
  gx.rect(0,0,VW,top,{c:PAL.bg});gx.rect(0,top,VW,8,{c:PAL.bg,c2:PAL.bg+'00'});const res=(x,w,l,v,dia)=>{gx.rect(x,10,w,30,{r:10,c:PAL.pan,b:PAL.line,bw:1});const lw=gx.tw(l,{s:12}),vw=gx.tw(v,{s:14.5,f:'h',w:700}),ic=dia==null?0:18;let X=x+(w-lw-vw-6-ic)/2;if(ic){coin(X+6,25,6,dia);X+=ic}gx.text(l,X,25,{s:12,c:PAL.mut});gx.text(v,X+lw+6,25,{s:14.5,f:'h',w:700})},g=6,W=VW-32-g*2,a=W*.37;
  res(16,a,'골드',PROF.gold.toLocaleString(),0);res(16+a+g,W*.34,'다이아',String(PROF.dia),1);res(16+a+g*2+W*.34,W*.29,'레벨',String(PROF.lv));
  // 아래: 탭
  const ny=VH-nav,cw=(VW-8)/TABS.length;gx.rect(0,ny-10,VW,14,{c:'#14213a00',c2:'#14213a',a:.05});gx.rect(0,ny,VW,nav,{c:PAL.dk?'#0a1220':'#ffffff'});gx.rect(0,ny,VW,1,{c:PAL.line});gx.rect(ui.a('navx',4+ti*cw,20)+2,ny+5,cw-4,54,{r:10,c:PAL.nav});
  TABS.forEach(([k,n],i)=>{const on=k===tab,x=4+cw*(i+.5),c=on?PAL.acc:PAL.mut;drawIcon(k,x,ny+24,24,c,1.8);gx.text(n,x,ny+46,{s:11,w:on?700:400,al:.5,c,max:cw-6});ui.hit('tab:'+k,4+cw*i,ny,cw,nav,{mute:1,fn:()=>homeAct('tab',k)})});
  drawModals()}
// 배경 구장에 서 있는 말들
const MASC=[['P',.0],['SS',.9],['2B',1.7],['3B',2.6],['1B',3.3],['LF',4.4],['RF',5.2],['CF',6]];
function homeMascots(){const c=CAMS.bat,R=['jet','laser','cannon','drill'];MASC.map(([k,o],i)=>{const[X,Z]=wp(FIELD[k][2]);return[Z,X,o,i]}).sort((a,b)=>b[0]-a[0]).forEach(([Z,X,o,i])=>{const[x,y,s]=P3(X,Z,0,c),k=figK(s,c),b=Math.sin(gx.t*2+o)*.012;gx.rect(x-k*.3,y-k*.08,k*.6,k*.16,{r:k*.08,c:'#000',a:.28});gx.at(x,y,{sx:1-b*.6,sy:1+b},()=>pawnSpr(0,0,k,{col:TCOL[1],role:R[i%4],mode:SKIN.on,glove:1}))})}

const TAB_DRAW={
  play(y0,y1,W){
    const x=16,w=W-32,t=gx.t;let y=y0+4;
    // 시즌
    gx.save();gx.rect(x,y,w,76,{r:12,c:PAL.dk?'#1e3158':'#074ca1'});if(PAL.dk)gx.rect(x,y,w,76,{r:12,c:'#ffffff00',b:'#3a4f7a',bw:1});gx.text('시즌 1 · 개막 준비',x+14,y+23,{s:16.5,f:'h',w:700,c:'#fff'});gx.text('시즌 패스와 보상은 준비 중이에요',x+14,y+44,{s:12.3,c:'#dbe7f8'});gx.text('0 / 30',x+w-14,y+23,{s:13,c:'#dbe7f8',al:1});ui.bar(x+14,y+60,w-28,5,0,PAL.red,'#ffffff33');gx.restore();y+=88;
    // 구장
    const bh=Math.min(176,(y1-y)*.38),mh=54,ah=y1-y-bh-mh-30;gx.save();gx.clip(x,y,w,ah);const z=Math.max(w/400,ah/330)*1.05;gx.save();gx.move(x+w/2,y+ah*.56);gx.zoom(z);gx.move(-200,-195);const wn=[200-w/2/z-2,195-ah*.56/z-2,200+w/2/z+2,195+ah*.44/z+2];drawStadium(CAMS.bat,wn,{cheer:.05});homeMascots();gx.restore();gx.rect(x,y+ah*.5,w,ah*.5,{c:'#060c1800',c2:'#060c18',a:.82});gx.restore();maskCorner(x,y,w,ah,12);
    gx.text('BaseDeck',x+14,y+ah-42,{s:31,f:'d',w:700,c:'#fff'});gx.text('구종과 코스를 숨기는 투수, 카드로 노려치는 타자',x+14,y+ah-17,{s:12,c:'#dfe7f3',max:w-28});
    {const mw=206,mx=x+w-mw-10,my_=y+10;gx.rect(mx,my_,mw,72,{r:10,c:PAL.pan,b:PAL.dk?PAL.acc:PAL.red,bw:1.6});gx.text('일일 미션',mx+12,my_+15,{s:11,w:700,c:PAL.dk?PAL.acc:PAL.red});gx.text(MIS_DAY.t,mx+12,my_+35,{s:15,w:700,max:mw-24});ui.bar(mx+12,my_+53,mw-68,5,MIS_DAY.v/MIS_DAY.n,PAL.dk?PAL.acc:PAL.red);gx.text(`${MIS_DAY.v} / ${MIS_DAY.n}`,mx+mw-12,my_+56,{s:12,w:700,al:1});ui.hit('mis',mx,my_,mw,72,{fn:()=>homeAct('mispanel')})}
    y+=ah+12;
    // 게임 모드
    rowBox('mode',x,y,w,mh);const lw=gx.text('게임 모드',x+16,y+mh/2,{s:12.3,c:PAL.mut});gx.text(modeLabel(),x+16+lw+12,y+mh/2,{s:15.5,w:700,c:PAL.acc});gx.text('▾',x+w-16,y+mh/2,{s:13,al:1,c:PAL.acc});ui.hit('mode',x,y,w,mh,{fn:()=>homeAct('modepanel')});y+=mh+8;
    // 플레이 볼과 덱
    const P=myP(),T=myBt(),r=Math.min(80,(y1-y-14)/2),cy=y+(y1-y)/2,cx=W/2,dn=ui.isDown('play');
    gx.at(cx,cy,{s:dn?.965:1},()=>{gx.rect(-r-5,-r-5,r*2+10,r*2+10,{r:r+5,c:PAL.dk?'#f5c518':'#074ca1',a:PAL.dk?.2:.15});gx.rect(-r,-r+5,r*2,r*2,{r,c:'#074ca1',soft:12,a:PAL.dk?0:.18});
      gx.img(gx.sprite('pbtn'+PAL.dk,160,160,g=>{const q=g.createRadialGradient(56,48,8,80,80,80);q.addColorStop(0,'#ffffff');q.addColorStop(.6,'#f6f3ec');q.addColorStop(1,'#e3dccd');g.fillStyle=q;g.beginPath();g.arc(80,80,80,0,7);g.fill();g.save();g.clip();g.strokeStyle='#ea0029';g.lineWidth=3;g.setLineDash([7,5]);for(const d of[-1,1]){g.beginPath();g.ellipse(80+d*96,80,48,88,0,0,7);g.stroke()}g.restore()}),-r,-r,r*2,r*2);
      const s=r*.355,c=PAL.dk?'#1b2333':'#074ca1';gx.text('PLAY',0,-s*.5,{s,f:'d',w:700,al:.5,c});gx.text('BALL',0,s*.52,{s,f:'d',w:700,al:.5,c})});ui.hit('play',cx-r,cy-r,r*2,r*2,{mute:1,fn:()=>homeAct('playball')});
    const sw=(w-r*2-28)/2,side=(id,X,lab,D,ok,v)=>{const h=78,Y=cy-h/2;rowBox(id,X,Y,sw,h);gx.text(lab,X+sw/2,Y+(ok?28:22),{s:11.5,al:.5,c:PAL.mut});gx.text(D.name,X+sw/2,Y+(ok?50:42),{s:14.5,w:700,al:.5,max:sw-12});if(!ok)gx.text('미완성',X+sw/2,Y+61,{s:11.5,al:.5,c:PAL.red});ui.hit(id,X,Y,sw,h,{fn:()=>homeAct('deckpanel',v)})};side('dk:p',x,'투수 덱',P,pOk(P),'p');side('dk:b',x+w-sw,'타자 덱',T,bOk(T),'b')},
  deck(y0,y1,W){
    const pit=(SET.dk||'bat')==='pit',B=pit?myP():myBt(),kd=pit?'p':'b',D=decks(),cur=D[kd+'cur'],x=16,w=W-32;let y=y0+4;
    ui.tabs('dk',x,y,w,42,[['bat','타자 덱'],['pit','투수 덱']],pit?'pit':'bat',v=>homeAct('dk',v));y+=52;
    D[kd].forEach((d,i)=>{const X=x+i*44,on=i===cur,ok=(pit?pOk:bOk)(d);gx.rect(X,y,38,38,{r:9,c:on?PAL.acc:PAL.pan,b:on?PAL.acc:PAL.line,bw:1});gx.text(i+1,X+19,y+19,{s:15,w:700,al:.5,c:on?PAL.accT:PAL.ink});if(!ok)gx.rect(X+29,y+4,6,6,{r:3,c:PAL.red});ui.hit('slot'+i,X,y-3,40,44,{fn:()=>homeAct('slot',i)})});
    const nx=x+5*44+4,nw=w-(nx-x);ui.field('dname',nx,y,nw,38,{bare:1,al:1,pad:26,get:()=>B.name,set:v=>{B.name=v.slice(0,12)},max:12,s:15,ph:'덱 이름',done(){if(!B.name.trim())B.name=(pit?'투수 덱 ':'타자 덱 ')+(cur+1);B.name=B.name.trim();saveMy()}});drawIcon('pen',nx+nw-9,y+19,17,PAL.acc,1.9);y+=48;
    if(!pit){ui.seg('bv',x,y,w,40,[['cards','스윙 카드'],['order','선수 카드']],SET.bv||'cards',v=>homeAct('bv',v));y+=46}
    ui.scroll('deck'+(pit?'p':(SET.bv||'cards')),4,y,W-8,y1-y,w=>pit?deckPit(w):(SET.bv||'cards')==='order'?deckOrder(w):deckCards(w))},
  shop(y0,y1,W){page(y0,y1,W,'shop',f=>{
    f.h('상점');f.muted('카드팩은 준비 중이에요.');const cw=(f.w-10)/2;[['기본 카드팩','스윙 카드 3장','골드 500'],['프리미엄 카드팩','스윙 카드 5장 · 희귀 1장 확정','다이아 100']].forEach(([a,b,c],i)=>{const x=f.x+i*(cw+10),y=f.y;rowBox('',x,y,cw,188);gx.rect(x+cw/2-27,y+18,60,80,{r:6,c:PAL.accD,a:.55});gx.rect(x+cw/2-30,y+14,60,80,{r:6,c:i?'#1d2a44':'#074ca1'});gx.rect(x+cw/2-30,y+30,60,1.2,{c:'#ffffff55'});drawBall(x+cw/2,y+58,13);gx.text(a,x+cw/2,y+113,{s:14.5,w:700,al:.5});gx.text(b,x+cw/2,y+132,{s:11.3,al:.5,c:PAL.mut,max:cw-14});ui.btn('buy'+i,x+10,y+146,cw-20,32,c,{off:1,s:13})});f.y+=202;
    f.h('선수 스킨');f.muted('선수 말에 역할군 장식을 더해요. 한 번에 하나만 적용되고, 적용 중인 스킨을 다시 누르면 해제돼요.');
    Object.entries(SKINS).forEach(([k,S])=>{const own=SKIN.own.includes(k),on=SKIN.on===k,y=f.y;rowBox('',f.x,y,f.w,92,{on});gx.rect(f.x+8,y+8,126,76,{r:7,c:'#2f7d45'});['jet','laser','cannon','drill'].forEach((r,i)=>pawnSpr(f.x+26+i*30,y+74,44,{col:TCOL[0],role:r,mode:k}));gx.text(S.n,f.x+144,y+20,{s:15,w:700});ui.rich(S.d,f.x+144,y+32,f.w-152,{s:11.5,c:PAL.mut});ui.btn('skin'+k,f.x+f.w-98,y+58,90,27,on?'적용 중 · 해제':own?'적용':'다이아 '+S.price,{st:on?'white':'pri',s:12.5,r:7,fn:()=>homeAct('skin',k)});f.y+=100});
    f.h('외형');const q=(f.w-10)/2;['배트','유니폼','구장','카드 테두리'].forEach((a,i)=>{const x=f.x+(i%2)*(q+10),y=f.y+(i>>1)*54;rowBox('',x,y,q,46);gx.text(a,x+14,y+23,{s:14,w:700});gx.text('준비 중',x+q-14,y+23,{s:12,al:1,c:PAL.mut})});f.y+=112})},
  soc(y0,y1,W){page(y0,y1,W,'soc',f=>{f.h('친구와 대전');f.p('방 코드로 친구와 실시간 대전을 해요.',{c:PAL.mut});ui.btn('online',f.x,f.y+2,170,42,'실시간 대전 열기',{st:'pri',s:15,fn:()=>homeAct('online')});f.y+=66;f.h('기록');gx.rect(f.x,f.y,f.w,76,{r:12,c:PAL.pan,b:PAL.line,bw:1});ui.rich('전적, 통계, 하이라이트는<br>계정 연동 후 제공할 예정이에요.',f.x+12,f.y+18,f.w-24,{s:13.5,al:.5,c:PAL.mut});f.y+=90})},
  set(y0,y1,W){page(y0,y1,W,'set',f=>{f.h('설정');
    const row=(id,t,v,fn)=>{const y=f.y;rowBox(id,f.x,y,f.w,50);gx.text(t,f.x+14,y+25,{s:15});gx.text(v,f.x+f.w-14,y+25,{s:13,al:1,c:PAL.acc});ui.hit(id,f.x,y,f.w,50,{fn});f.y+=58};
    // 켜고 끄는 설정: 두 단추 중 고름. a는 homeAct의 켬/끔 뒤집기
    const sw=(a,t,on,sub)=>{const y=f.y,w=136;rowBox('',f.x,y,f.w,50);const tw=gx.text(t,f.x+14,y+25,{s:15});if(sub)gx.text(sub,f.x+22+tw,y+25.5,{s:11.5,c:PAL.mut,max:f.w-w-36-tw});ui.seg('set:'+a,f.x+f.w-w-6,y+6,w,38,[[0,'끔'],[1,'켬']],on?1:0,()=>homeAct(a));f.y+=58};
    row('rules','게임 규칙','보기',()=>homeAct('rules'));sw('auto','결과 자동 넘기기',autoOn());sw('sfx','효과음',SND.on.sfx);sw('lefty','왼손잡이 모드',PREF.lefty,'버튼을 왼쪽에');sw('stlkeep','도루 유지하기',PREF.stealKeep);
    {const y=f.y,v=themeSet();rowBox('',f.x,y,f.w,108);gx.text('화면 테마',f.x+14,y+22,{s:15});ui.seg('set:theme',f.x+8,y+40,f.w-16,38,[['light','라이트'],['dark','다크'],['auto','실시간'],['sys','적응형']],v,q=>homeAct('theme',q));gx.text({light:'늘 밝은 화면으로 보여요',dark:'늘 어두운 화면으로 보여요',auto:'일몰부터 일출 전까지 다크로 바뀌어요',sys:'기기의 라이트·다크 설정을 따라가요'}[v],f.x+14,y+93,{s:12,c:PAL.mut});f.y+=116}
    row('reset','내 덱 기본값으로','초기화',()=>{SET.modal='reset'});
    f.y+=4;gx.text('버전 '+VER,f.x+f.w,f.y+8,{s:12,al:1,c:PAL.mut});f.y+=24})}};
// 상점·친구·설정의 공통 틀
function page(y0,y1,W,id,body){ui.scroll('pg'+id,4,y0,W-8,y1-y0,w=>{const f=ui.flow(12,6,w-24);body(f);return f.y+14})}
// 그림 위 모서리를 바탕색으로 덮어 둥근 틀처럼
function maskCorner(x,y,w,h,r){const s=gx.sprite('mc'+PAL.bg+r,r,r,g=>{g.fillStyle=PAL.bg;g.beginPath();g.moveTo(0,0);g.lineTo(r,0);g.arc(r,r,r,-Math.PI/2,Math.PI,true);g.closePath();g.fill()});for(const[a,b,c,d]of[[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]])gx.at(a,b,{sx:c,sy:d},()=>gx.img(s,0,0,r,r))}

// ── 덱: 스윙 카드
const cardTile=(id,k,x,y,w,h,o={})=>{gx.at(x+w/2,y+h/2,{s:ui.isDown(id)?.96:1,a:o.dim?.5:1},()=>{gx.rect(-w/2,-h/2,w,h,{r:9,c:o.on?PAL.sel:PAL.pan,b:o.on?PAL.acc:PAL.line,bw:o.on?1.8:1});const m=Math.min(w*.5,h*.56);drawMini(k,-m/2,-h/2+h*.12,m);gx.text(CARDS[k].n,0,h/2-h*.16,{s:o.s||12,w:700,al:.5,max:w-8});if(o.cost)gx.rect(-w/2+5,-h/2+5,19,19,{r:9.5,c:PAL.dk?'#7a4bd6':PAL.red}),gx.text(CARDS[k].c,-w/2+14.5,-h/2+14.7,{s:12,w:700,al:.5,c:'#fff'});if(o.n)ui.chip(o.n,w/2-5,-h/2+14,{al:1,s:11.5,tc:PAL.accT,min:20})});ui.hit(id,x,y,w,h,{fn:o.fn})};
function deckCards(w){
  const B=myBt(),n=deckN(B.deck),cst=deckC(B.deck),srt=SET.srt||'cost',pw=k=>{const x=cellsOf(k);return x.d*10+x.l},x0=12,W=w-24;let y=6;
  const one=Object.keys(B.deck).sort((a,b)=>CARDS[a].c-CARDS[b].c||a.localeCompare(b)).flatMap(k=>Array(B.deck[k]).fill(k)),okc=n===DECK_N&&cst<=DECK_COST,tip='카드 모양은 우타자 기준이에요. 좌타자는 좌우가 뒤집혀요. 덱 카드를 누르면 빠져요.'+(okc?(luFull(B)?' <b class="grn">덱 완성</b>':' <b class="grn">스윙 카드 완성</b> <b class="red">선수 카드에서 타순 9명을 채워야 덱이 완성돼요.</b>'):''),th=ui.richH(tip,W-24,{s:12}),cw=(W-24-18)/4,ch=74,bh=34+ch*2+8+10+th+8;
  gx.rect(x0,y,W,bh,{r:12,c:PAL.pan,b:PAL.line,bw:1});gx.text(`내 덱 ${n}/${DECK_N}장`,x0+12,y+19,{s:14.3,w:700});gx.text(`비용 ${cst}/${DECK_COST}`,x0+W-12,y+19,{s:13.5,al:1,c:cst>DECK_COST?PAL.red:PAL.mut});
  for(let i=0;i<DECK_N;i++){const X=x0+12+(i%4)*(cw+6),Y=y+34+(i>>2)*(ch+8),k=one[i];if(k)cardTile('dm'+i,k,X,Y,cw,ch,{on:0,s:11.3,fn:()=>homeAct('dm',k)});else gx.rect(X,Y,cw,ch,{r:9,c:PAL.bg,b:PAL.line,bw:1.4})}
  ui.rich(tip,x0+12,y+34+ch*2+18,W-24,{s:12,c:PAL.mut});y+=bh+12;
  const flt=SET.flt||'all',fw=ui.pick('flt',x0,y,'필터',{all:'전체',own:'보유',not:'미보유'}[flt],()=>{SET.flt={all:'own',own:'not',not:'all'}[flt]});ui.pick('srt',x0+fw+3,y,'정렬',{cost:'비용',power:'파워(진한 칸)',name:'이름'}[srt],()=>{SET.srt={cost:'power',power:'name',name:'cost'}[srt]});ui.btn('pre',x0+W-84,y,84,32,'추천 덱',{s:13.5,on:SET.pre,fn:()=>homeAct('presets')});y+=42;
  if(SET.pre){const L=[...Object.entries(BATTERS).map(([k,b])=>[b.n,()=>homeAct('bdp',k)]),['비우기',()=>homeAct('bdc')]],bw=(W-18)/4;L.forEach(([t,fn],i)=>ui.btn('pre'+i,x0+i*(bw+6),y,bw,32,t,{s:13,fn}));y+=42}
  const list=BUILD_CARDS.filter(k=>flt==='all'||OWNED(k)===(flt==='own')).sort(srt==='cost'?(a,b)=>CARDS[a].c-CARDS[b].c||pw(b)-pw(a):srt==='power'?(a,b)=>pw(b)-pw(a)||CARDS[a].c-CARDS[b].c:(a,b)=>CARDS[a].n.localeCompare(CARDS[b].n,'ko')),c3=(W-16)/3,h3=86;
  list.forEach((k,i)=>{const m=B.deck[k]||0;cardTile('dpl'+k,k,x0+(i%3)*(c3+8),y+(i/3|0)*(h3+8),c3,h3,{on:m>0,n:m||null,cost:1,dim:m>=MAX_COPY,s:13,fn:()=>homeAct('dpl',k)})});
  if(!list.length)y+=ui.rich('조건에 맞는 카드가 없어요.',x0,y+8,W,{al:.5,c:PAL.mut})+20;
  return y+Math.ceil(list.length/3)*(h3+8)+10}

// ── 덱: 선수 카드(왼쪽 쌓은 타순, 오른쪽 수비 위치, 아래 목록)
// 끌어다 놓기. draw는 (ax,ay)를 중심으로 그림. 잡은 자리와 카드 사이 간격을 기억해, 집는 순간 카드가 움직이지 않게 함
// o: ax·ay 카드 중심, tilt 기울기, up 중심에서 카드 위 끝까지, side 있으면 이름표를 그만큼 오른쪽 옆에, nm(v) 이름표에 쓸 자리와 선수
function dndHit(id,g,v,x,y,w,h,draw,fn,o){const{ax=x+w/2,ay=y+h/2,tilt=0,up=h/2,side=0,nm}=o;ui.hit(id,x,y,w,h,{fn,drop:g,dv:String(v),drag:{start(P){const m=P.hit.m;P.ox=(m[0]*ax+m[4])/gx.dpr-P.x0;P.oy=(m[3]*ay+m[5])/gx.dpr-P.y0},
  draw(P){const m=gx.M,X=((P.x+P.ox)*gx.dpr-m[4])/m[0],Y=((P.y+P.oy)*gx.dpr-m[5])/m[3];gx.save();gx.move(X,Y);gx.rot(-tilt);if(tilt)gx.fade(.94);draw();gx.restore();
    // 누구와 바뀌는지: 든 카드 옆(자리가 없으면 위)에 이름표
    const t=ui.over(P.x,P.y,q=>q.drop===g&&q.dv!==String(v)),ov=t?t.dv:null;if(P.over!==ov){P.over=ov;ui.inval()}if(!t)return;const a=nm(v)+'  ↔  ',b=nm(t.dv),A={s:14,w:500,c:'#fff'},B={s:14,w:700,c:'#f5c518'},wa=gx.tw(a,A),W=wa+gx.tw(b,B)+26,sx=Math.min(X+side,APP.VW-W-8),at=side&&sx>X+side-20,lx=at?sx:clamp(X-W/2,8,APP.VW-W-8),ly=at?Y-17:Math.max(6,Y-up-44);gx.rect(lx,ly,W,34,{r:9,c:'#14213a'});gx.text(a,lx+13,ly+17,A);gx.text(b,lx+13+wa,ly+17,B)},
  end(P,ok){const t=ok&&ui.over(P.x,P.y,q=>q.drop===g&&q.dv!==String(v));if(t){SET.gsel=null;luSwap(g,v,t.dv)}}}})}
// 지금 이 자리 위에 있는지. 누를 자리는 그리면서 등록되므로, 앞 프레임을 다 그린 뒤(draw) 찾아 둔 값(P.over)을 씀
const dndOver=(g,v)=>{const P=ui.P();return!!P&&P.mode==='drag'&&P.hit.drop===g&&P.over===String(v)};
const dndSrc=(g,v)=>{const P=ui.P();return P&&P.mode==='drag'&&P.hit.drop===g&&P.hit.dv===String(v)};
function deckOrder(w){
  const B=myBt(),lu=lineupOf(B),lp=posOf(B),used=new Set(lu.filter(Boolean)),emp=lu.filter(k=>!k).length,x0=12,W=w-24;let y=12;
  const lw=W*.42,cw=lw-29,D=cw*.262,fx=x0+lw+12,fw=W-lw-12,fc=(fw-14)/3,fh=fc*1.4,H=Math.max(D*9+90,(fh+13)*4);
  // 쌓은 타순: 위에서부터 겹쳐 이름 띠만 보임
  let oi=-1;const onm=v=>`${+v+1}번 ${lu[v]?PLAYERS[lu[v]].n:'빈칸'}`,pnm=p=>{const k=lu[lp.indexOf(p)];return`${p} ${k?PLAYERS[k].n:'빈칸'}`};gx.save();gx.clip(0,y-10,x0+lw+8,H-8);lu.forEach((k,i)=>{const X=x0+29,Y=y+D*i,ov=dndOver('ord',i),sx=ov?7:0;if(ov)oi=i;
    if(k&&!dndSrc('ord',i))drawPCard(k,X+sx,Y,cw,{sh:0});else{gx.rect(X+sx,Y,cw,cw*1.4,{r:8,c:PAL.bg,b:PAL.line,bw:1.6});gx.text(k?'':'비어 있음',X+cw/2,Y+D*.5,{s:12,al:.5,c:PAL.mut})}
    gx.rect(x0,Y+D*.11,24,D*.78,{r:6,c:ov?(PAL.dk?'#ffffff':'#f5c518'):PAL.acc});gx.text(i+1,x0+12,Y+D*.5,{s:13,f:'h',w:700,al:.5,c:ov?'#1b1600':PAL.accT});
    dndHit('ord'+i,'ord',i,x0,Y,lw,i===8?D*1.6:D,()=>{if(!k)return;gx.rect(-cw/2+1,-D/2+4,cw-2,D,{r:7,c:'#14213a',soft:7,a:.35});gx.save();gx.clip(-cw/2,-D/2,cw,D+2);drawPCard(k,-cw/2,-D/2,cw,{sh:0});gx.restore();gx.rect(-cw/2,-D/2,cw,D+2,{r:7,c:'#00000000',b:'#1d2a44',bw:1.6})},k?()=>homeAct('pdet',k):undefined,{ax:x0+29+cw/2,ay:Y+D/2,up:D/2,side:cw/2+18,nm:onm})});gx.restore();
  {const X=x0+22,Y=y+D*9.02,h=H-D*9.02,PW=lw-15;gx.rect(X,Y-3,PW,8,{r:4,c:'#0d1626',soft:5,a:.3});gx.rect(X,Y,PW,h,{r:10,c:'#2b3f66',c2:'#16213a'});gx.rect(X+6,Y+6,PW-12,h-12,{r:6,c:'#ffffff00',b:'#ffffff40',bw:1});gx.rect(X+PW/2-13,Y-13,26,26,{r:13,c:PAL.bg});gx.rect(X+PW/2-14,Y-14,28,14,{c:'#00000000'});gx.text('타순',X+PW/2,Y+h*.42,{s:19,f:'d',w:700,al:.5,c:'#fff',k:.16});gx.text(emp?`빈칸 ${emp}`:'9명 완성',X+PW/2,Y+h*.7,{s:12.3,w:700,al:.5,c:emp?'#ff9d93':'#bfe7c9'})}
  // 바뀔 카드: 이름 띠 둘레를 금색으로(아래 카드에 가리지 않게 맨 위에)
  if(oi>=0){const X=x0+36,Y=y+D*oi;gx.rect(X-3,Y-3,cw+6,D+5,{r:9,c:'#f5c51838',b:'#f5c518',bw:3.5});ui.inval()}
  // 수비 위치
  ['LF','CF','RF','SS',null,'2B','3B','C','1B','DH'].forEach((p,i)=>{const c=i===9?1:i%3,r=i===9?3:i/3|0,X=fx+c*(fc+7),Y=y+r*(fh+13),pos=(t,yy,col)=>{const pw=Math.max(24,gx.tw(t,{s:11,f:'h',w:700})+10);gx.rect(X+fc/2-pw/2-1.2,yy-1.2,pw+2.4,18.4,{r:5.5,c:'#1d2a44'});gx.rect(X+fc/2-pw/2,yy,pw,16,{r:4.5,c:'#fff'});gx.text(t,X+fc/2,yy+8.3,{s:11,f:'h',w:700,al:.5,c:col})};
    if(!p){drawBack(X,Y,fc);pos('투수',Y+fh-9,'#d6213a');return}const ix=lp.indexOf(p),k=lu[ix],on=SET.gsel===p||dndOver('pos',p);
    if(k&&!dndSrc('pos',p))drawPCard(k,X,Y,fc,{on,sh:0});else gx.rect(X,Y,fc,fh,{r:7,c:PAL.bg,b:on?PAL.gold:PAL.line,bw:1.6});pos(p,Y+fc*.255,'#d6213a');
    dndHit('pos'+p,'pos',p,X,Y,fc,fh,()=>{if(k)drawPCard(k,-fc/2,-fh/2,fc)},()=>homeAct('gsel',p),{tilt:.04,nm:pnm})});
  y+=H+12;y+=ui.rich('카드를 누르면 특성·필살기를 보고 타순에 넣거나 뺄 수 있어요. 타순 카드는 끌어다 놓아 순서를 바꾸고, 수비 위치는 두 칸을 차례로 누르거나 끌어다 놓아 바꿔요.'+(emp?` <b class="red">빈 타순이 ${emp}칸 있어 덱이 미완성이에요. 9명을 모두 채워야 경기를 할 수 있어요.</b>`:''),x0,y,W,{s:12.8,c:PAL.mut});
  const q0=ui.flow(x0,y,W);q0.div('선수 목록');y=q0.y;
  // 목록 거르기
  const pc=SET.pcls||'all',pb=SET.pbat||'all',ps=SET.psrt||'no',f=[['all','전체'],...Object.entries(CLS).map(([k,C])=>[k,C.n])],bw=(W-4*5)/5;
  f.forEach(([k,t],i)=>{const on=k===pc,x=x0+i*(bw+5),c=k==='all'?PAL.acc:RCOL[k];gx.rect(x,y,bw,32,{r:9,c:on?c:PAL.pan,b:on?c:PAL.line,bw:1});gx.text(t,x+bw/2,y+16,{s:13,w:on?700:500,al:.5,c:on?(k==='all'?PAL.accT:'#fff'):k==='all'?PAL.ink:c});ui.hit('pcls'+k,x,y-2,bw,36,{fn:()=>{SET.pcls=k}})});y+=41;
  const nx=ui.pick('pbat',x0,y,'타석',{all:'전체',좌:'좌타',우:'우타'}[pb],()=>{SET.pbat={all:'좌',좌:'우',우:'all'}[pb]});ui.pick('psrt',x0+nx+4,y,'정렬',{no:'기본',name:'이름',use:'타순 먼저'}[ps],()=>{SET.psrt={no:'name',name:'use',use:'no'}[ps]});y+=46;
  const nm=(a,b)=>PLAYERS[a].n.localeCompare(PLAYERS[b].n,'ko'),pks=Object.keys(PLAYERS).filter(k=>(pc==='all'||PLAYERS[k].c===pc)&&(pb==='all'||PLAYERS[k].bat===pb)).sort(ps==='name'?nm:ps==='use'?(a,b)=>(used.has(a)?lu.indexOf(a):99)-(used.has(b)?lu.indexOf(b):99)||a.localeCompare(b):(a,b)=>a.localeCompare(b));
  const g=14,c3=(W-2*g-8)/3,h3=c3*1.4;pks.forEach((k,i)=>{const X=x0+4+(i%3)*(c3+g),Y=y+(i/3|0)*(h3+16),id='pd'+k,u=used.has(k);if(gx.seen(X-8,Y-8,c3+16,h3+20))gx.at(X+c3/2,Y+h3/2,{s:ui.isDown(id)?.97:1},()=>{drawPCard(k,-c3/2,-h3/2,c3,{dim:u});if(u)ui.chip(`${lu.indexOf(k)+1}번 타자`,0,-10,{al:.5,c:'#0a3a8c',s:13})});ui.hit(id,X,Y,c3,h3,{fn:()=>homeAct('pdet',k)})});
  y+=Math.ceil(pks.length/3)*(h3+16)+4;if(!pks.length)y+=ui.rich('조건에 맞는 선수가 없어요.',x0,y,W,{al:.5,c:PAL.mut})+20;
  for(const[c,C]of Object.entries(CLS)){const mk=`타격: ${kwFmt(C.bat)}<br>수비: ${C.def}`,h=ui.richH(mk,W-80,{s:12.5})+14;gx.rect(x0,y,W,h,{r:8,c:PAL.pan});gx.rect(x0,y,4,h,{r:2,c:RCOL[c]});ui.chip(C.n,x0+14,y+h/2,{c:RCOL[c],s:11.5});ui.rich(mk,x0+68,y+7,W-80,{s:12.5});y+=h+6}
  return y+10}

// ── 덱: 투수
const pcFlow=(f,k)=>{const Q=PCARDS[k];gx.text(Q.n,f.x+2,f.y+11,{s:20,f:'d',w:700,k:.16});gx.text(Q.hand==='L'?'좌투':'우투',f.x+11+gx.tw(Q.n,{s:20,f:'d',w:700}),f.y+13,{s:12.5,c:PAL.mut});f.y+=28;f.p(`<b>특성 [${Q.tr}]</b> ${kwFmt(Q.td)}`,{s:13.3});f.p(`<b>필살기 [${Q.sp}]</b> ${kwFmt(Q.sd)}`,{s:13.3});f.p(`어울리는 덱: ${Q.ex}`,{s:12.8,c:PAL.mut})};
function deckPit(w){
  const B=myP(),pk=pcKey(B),x0=12,W=w-24,cw=126;let y=10;const dn=ui.isDown('pcs');gx.at(x0+4+cw/2,y+cw*.7,{s:dn?.98:1},()=>drawPCard(pk,-cw/2,-cw*.7,cw));ui.hit('pcs',x0,y,cw+8,cw*1.4,{fn:()=>homeAct('pcs')});
  const f=ui.flow(x0+cw+20,y-2,W-cw-20);pcFlow(f,pk);ui.btn('pcsb',f.x,f.y+2,92,34,'투수 교체',{s:14,fn:()=>homeAct('pcs')});y=Math.max(f.y+44,y+cw*1.4+12);
  const tot=B.pit.reduce((a,k)=>a+(B.pdeck[k]||0),0),q=ui.flow(x0,y,W);q.div('구종 덱');y=q.y;gx.text(`구종 ${B.pit.length}/${NPIT} · 구종 덱 ${tot}/${PDECK_N}장`,x0,y+9,{s:17,f:'h',w:700});y+=28;
  B.pit.forEach(k=>{const n=B.pdeck[k],P=PITCHES[k],X=x0+W;gx.rect(x0,y,W,48,{r:10,c:PAL.pan});gx.text(P.n,x0+12,y+24,{s:15.3});gx.text(`${SPD[P.t]} · ${mv(baseMv(k,B.hand))}`,x0+110,y+24,{s:12.3,c:PAL.mut});
    ui.btn('pm'+k,X-122,y+6,40,36,'−',{s:18,off:n<=PMIN,fn:()=>homeAct('pm',k)});gx.text(n,X-64,y+24,{s:16,w:700,al:.5});ui.btn('pp'+k,X-46,y+6,40,36,'+',{s:18,off:n>=PMAX||tot>=PDECK_N,fn:()=>homeAct('pp',k)});y+=55});
  y+=ui.rich(pdOk(B.pit,B.pdeck)?'<b class="grn">투수 구종 덱 완성</b>':'<b class="red">구종 3~4개, 덱 10장을 맞춰 주세요.</b>',x0,y+2,W,{s:13})+2;
  const r=ui.flow(x0,y,W);r.div('구종 고르기');r.p(`흰 고리는 타자에게 보이는 곳, 빨간 점은 실제 도착하는 곳이에요. 구종당 ${PMIN}~${PMAX}장. 많이 넣은 구종일수록 자주 손에 들어오지만, 타자도 노리기 쉬워요.`,{s:12.8,c:PAL.mut});y=r.y+4;
  let x=x0;PITCHERS.forEach((p,i)=>{const bw=gx.tw(p.n,{s:13,w:500})+22;if(x+bw>x0+W){x=x0;y+=40}ui.btn('bpp'+i,x,y,bw,33,p.n,{s:13,fn:()=>homeAct('bpp',i)});x+=bw+7});y+=44;
  const c3=(W-16)/3,h3=112;Object.keys(PITCHES).forEach((k,i)=>{const X=x0+(i%3)*(c3+8),Y=y+(i/3|0)*(h3+8),on=B.pit.includes(k),off=!on&&B.pit.length>=NPIT,id='bp'+k,P=PITCHES[k],m=baseMv(k,B.hand);gx.at(X+c3/2,Y+h3/2,{s:ui.isDown(id)?.96:1,a:off?.45:1},()=>{gx.rect(-c3/2,-h3/2,c3,h3,{r:9,c:on?PAL.sel:PAL.pan,b:on?PAL.acc:PAL.line,bw:on?1.8:1});gx.text(P.n,0,-h3/2+16,{s:13,w:700,al:.5,max:c3-(on?52:10)});gx.img(moveSpr(m),-26,-h3/2+30,52,52);gx.text(`${SPD[P.t]} · ${mv(m)}`,0,h3/2-14,{s:11.8,al:.5,c:PAL.mut});if(on)ui.chip(B.pdeck[k],c3/2-6,-h3/2+15,{al:1,s:11.5,tc:PAL.accT,min:20})});ui.hit(id,X,Y,c3,h3,{fn:off?()=>ui.toast(`구종은 ${NPIT}개까지예요. 먼저 하나를 빼 주세요.`):()=>homeAct('bp',k)})});
  return y+4*(h3+8)+10}

// ── 창들
let RULES=null;
function rulesFlow(f){
  if(!RULES){RULES=[];const inl=n=>[...n.childNodes].map(c=>c.nodeType===3?esc(c.nodeValue):c.tagName==='B'?`<b>${inl(c)}</b>`:inl(c)).join('');
    const walk=n=>{for(const c of n.children){const t=c.tagName;if(t==='H3')RULES.push(['h',c.textContent]);else if(t==='LI')RULES.push(['li',kwFmt(inl(c))]);else if(t==='P')RULES.push(['p',inl(c)]);else if(t==='TABLE')RULES.push(['t',[...c.querySelectorAll('tr')].map(r=>[...r.children].flatMap(d=>[inl(d),...Array((d.colSpan||1)-1).fill('')]))]);else if(c.id==='pTab')RULES.push(['t',[['구종','구속','보이는 위치 → 실제 도착'],...Object.values(PITCHES).map(P=>[P.n,SPD[P.t],mv(P)])]]);else if(c.id==='cTab')RULES.push(['c']);else walk(c)}};walk($('rulesSrc').content)}
  for(const[k,v]of RULES){if(k==='h'){f.gap(6);f.h(v)}else if(k==='li')f.li(v);else if(k==='p')f.muted(v);else if(k==='t'){const n=v[0].length;f.table(v[0].map((t,i)=>[t,n===4?(i?1.1:.8):1]),v.slice(1))}else f.table([['카드',1.3],['모양',1],['비용',.6,1]],Object.keys(CARDS).map(c=>[CARDS[c].n,[34,(x,y)=>drawMini(c,x,y,34)],String(CARDS[c].c)]))}}
function drawModals(){
  const x=()=>homeAct('close'),m=SET.modal;
  if(SET.step==='wait'){const P=NET.peer&&NET.peer.presence,rd=P&&P.ready;
    modal('wait','대기실',f=>{f.p('방 코드',{al:.5,c:PAL.mut,s:13});gx.text(String(NET.code||'').split('').join(' '),f.x+f.w/2,f.y+26,{s:42,f:'h',w:700,al:.5,c:PAL.acc});f.y+=62;f.p(`친구에게 이 코드를 알려 주세요. 나는 <b>${TEAM[NET.me]}</b>팀이에요.`,{al:.5});
      const pl=(t,on)=>{gx.rect(f.x,f.y,f.w,40,{r:10,c:PAL.pan,b:PAL.line,bw:1});gx.rect(f.x+15,f.y+15,10,10,{r:5,c:on?'#4cd17b':'#b8c3d4'});gx.text(t,f.x+36,f.y+20,{s:14});f.y+=47};pl('나 · 준비 완료',1);pl('상대 · '+(!P?'아직 안 들어왔어요':rd?'준비 완료':'준비 중'),!!P);
      const a=gx.t*4;for(let i=0;i<3;i++)gx.rect(f.x+f.w/2-18+i*14,f.y+8-Math.max(0,Math.sin(a-i*.7))*7,8,8,{r:4,c:PAL.acc});f.y+=22;f.p(!P?'상대를 기다리는 중…':rd?'곧 시작해요…':'상대가 준비되면 바로 시작해요',{al:.5});f.p(`연결 상태: ${NET.room&&NET.room.connected&&NET.room.connected()?'연결됨':'연결 중'}`,{al:.5,s:12,c:PAL.mut})},{btns:[['나가기','white',()=>homeAct('leave')]]});return}
  if(m==='mis')modal('mis','미션',f=>{[['AI 대전 1승',0,1],['안타 5개',0,5],['삼진 3개 잡기',0,3]].forEach(([a,v,n])=>{gx.rect(f.x,f.y,f.w,46,{r:10,c:PAL.pan,b:PAL.line,bw:1});gx.text(a,f.x+14,f.y+23,{s:15});gx.text(`${v} / ${n}`,f.x+f.w-14,f.y+23,{s:15,w:700,al:1,c:PAL.acc});f.y+=53});f.muted('미션 진행과 보상은 준비 중이에요.')},{close:x,btns:[['닫기','white',x]]});
  else if(m==='rules')modal('rules','게임 규칙',f=>rulesFlow(f),{close:x,w:376});
  else if(m==='reset')modal('reset','덱 초기화',f=>{f.p(`지금 고른 투수 덱(<b>${esc(myP().name)}</b>)과 타자 덱(<b>${esc(myBt().name)}</b>)을 기본값으로 되돌릴까요?`,{s:14.5});f.p('<b class="red">되돌릴 수 없어요.</b>')},{close:x,btns:[['취소','white',x],['초기화','red',()=>homeAct('resetdeck')]]});
  else if(m==='deck'){const kd=SET.mk==='b'?'b':'p',D=decks(),cur=D[kd+'cur'],ok=kd==='p'?pOk:bOk;modal('deck',(kd==='p'?'투수':'타자')+' 덱 선택',f=>{D[kd].forEach((d,i)=>{const on=i===cur,id='pk'+i,y=f.y;rowBox(id,f.x,y,f.w,60,{on});gx.rect(f.x+12,y+15,30,30,{r:7,c:PAL.pan2});gx.text(i+1,f.x+27,y+30,{s:15,w:700,al:.5});gx.text(d.name,f.x+54,y+20,{s:15,w:700,max:f.w-120});gx.text(kd==='p'?`${PCARDS[pcKey(d)].n} · ${d.pit.map(q=>PITCHES[q].n).join(' · ')||'구종 없음'}`:Object.keys(d.deck).map(q=>CARDS[q].n).join(' · ')||'카드 없음',f.x+54,y+41,{s:12,c:PAL.mut,max:f.w-66});if(!ok(d))gx.text('미완성',f.x+f.w-12,y+20,{s:12,al:1,c:PAL.red});ui.hit(id,f.x,y,f.w,60,{fn:()=>homeAct('pickdeck',i)});f.y+=68})},{close:x,btns:[['덱 편집','white',()=>homeAct('editdeck')],['확인','pri',x]]})}
  else if(m==='pdet'&&PLAYERS[SET.pk]){const k=SET.pk,P=PLAYERS[k],C=CLS[P.c],lu=lineupOf(myBt()),i=lu.indexOf(k),full=lu.every(Boolean);
    modal('pdet','',f=>{const cw=132,y=f.y+4;drawPCard(k,f.x+4,y,cw);const X=f.x+cw+20;gx.text(P.n,X,y+18,{s:25,f:'h',w:700,max:f.w-cw-30});const tw=ui.chip(C.n,X,y+47,{c:RCOL[P.c],s:12});gx.text(P.bat+'타'+(pX(k)==='twin'?' (스위치 히터)':''),X+tw+7,y+47,{s:13.5,c:PAL.mut});if(i>=0)gx.text(`${i+1}번 타자 · ${posOf(myBt())[i]}`,X,y+72,{s:13.5,c:PAL.mut});f.y=y+cw*1.4+12;
      const sec=(t,mk)=>{gx.rect(f.x,f.y,f.w,1,{c:PAL.line});gx.text(t,f.x,f.y+19,{s:14,w:700});f.y+=32;f.p(mk,{s:13.6,g:10})};
      sec(`역할군 [${C.n}]`,`타격: ${kwFmt(C.bat)}<br>수비: ${C.def}`);sec(`특성 [${P.tr}]`,kwFmt(P.td));sec(`필살기 [${P.sp}]`,kwFmt(P.sd));kwLines(f,C.bat+' '+P.td+' '+P.sd)},{close:x,btns:[['닫기','white',x],i>=0?['타순에서 빼기','pri',()=>homeAct('ladd',k)]:[full?'타순이 가득 참':'타순에 넣기','pri',()=>homeAct('ladd',k),full]]})}
  else if(m==='pcs'){const cur=pcKey(myP()),k=PCARDS[SET.pcv]?SET.pcv:cur;modal('pcs','투수 교체',f=>{const g=9,cw=(f.w-3*g)/4,h=cw*1.4;Object.keys(PCARDS).forEach((q,i)=>{const X=f.x+(i%4)*(cw+g),Y=f.y+4+(i>>2)*(h+13),e=ui.isDown('pcv'+q)?.96:1;gx.at(X+cw/2,Y+h/2,{s:e},()=>{drawPCard(q,-cw/2,-h/2,cw,{on:q===k});if(q===cur)ui.chip('사용 중',0,-4,{al:.5,c:'#0a3a8c',s:11})});ui.hit('pcv'+q,X,Y,cw,h,{fn:()=>homeAct('pcv',q)})});f.y+=(h+13)*2+14;const y=f.y;pcFlow(f,k);f.y=Math.max(f.y,y+168)},{close:x,btns:[['닫기','white',x],[k===cur?'지금 투수':'이 투수로 교체','pri',()=>homeAct('ppk',k),k===cur]]})}
  else if(m==='mode'){const ai=SET.mode==='ai',busy=NET.status==='busy';modal('mode','게임 모드',f=>{const q=(f.w-10)/2;[['ai','AI 대전','AI와 한 경기'],['online','실시간 대전','방 코드로 친구와']].forEach(([v,n,d],i)=>{const X=f.x+i*(q+10),on=SET.mode===v;rowBox('md'+v,X,f.y,q,84,{on});gx.text(n,X+14,f.y+31,{s:19,f:'h',w:700});gx.text(d,X+14,f.y+57,{s:13,c:PAL.mut});ui.hit('md'+v,X,f.y,q,84,{fn:()=>homeAct('mode',v)})});f.y+=98;
      if(ai){f.muted('내 팀');const c3=(f.w-12)/3;[['away','▲ 원정'],['rand','무작위'],['home','▼ 홈']].forEach(([v,t],i)=>ui.btn('side:'+v,f.x+i*(c3+6),f.y,c3,42,t,{on:SET.side===v,s:15,fn:()=>homeAct('side',v)}));f.y+=54;f.muted('원정은 초에 먼저 공격, 홈은 말에 공격해요. 경기는 3이닝이에요.')}
      else{f.h('방 만들기');f.muted('방장은 원정팀이에요. 경기는 3이닝이에요.');ui.btn('host',f.x,f.y,f.w,42,'방 만들기',{st:'pri',s:15,off:busy,fn:()=>homeAct('host')});f.y+=58;f.h('코드로 입장');f.muted('친구가 알려준 4글자 코드를 넣으세요. 입장하면 홈팀이에요.');const cw=f.w*.56;ui.field('code',f.x,f.y,cw,44,{get:()=>SET.code||'',set:v=>{SET.code=v.replace(/[^a-zA-Z0-9]/g,'').toLowerCase().slice(0,4)},max:4,sync:1,s:24,ph:'k7m2',enter:()=>homeAct('join')});ui.btn('join',f.x+cw+10,f.y,f.w-cw-10,42,'입장',{st:'pri',s:15,off:busy,fn:()=>homeAct('join')});f.y+=60;
        if(!(window.claude&&window.claude.use))f.p('<b class="red">와이파이를 권장해요.</b> 모바일 데이터에서는 두 폰이 서로 연결되지 않을 수 있어요.',{s:12});if(busy)f.p('<b class="blue">연결하는 중…</b>');f.muted('내 덱으로 바로 들어가요. 경기 중에 새로고침하거나 나가면 그 경기는 이어갈 수 없어요.')}},{close:x,btns:[['확인','pri',x]]})}}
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
  else if(a==='theme')themePick(v)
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
