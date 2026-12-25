// 그림: 선수 말·타자·심판·공, 선수/투수/스윙/구종 카드, 좌우 문양, 구장. 캔버스 2D로 그려 gfx 텍스처로 씀
const PSKIN='#f3cda4';
const cardMix=(a,b,p)=>{const h=x=>{const n=parseInt(x.slice(1),16);return[n>>16,n>>8&255,n&255]},A=h(a),B=h(b);return'#'+A.map((v,i)=>Math.round(v*(1-p)+B[i]*p).toString(16).padStart(2,'0')).join('')};
const lighten=(h,p)=>cardMix(h,'#ffffff',p),darken=(h,p)=>cardMix(h,'#0a1428',p);
const rr=(g,x,y,w,h,r)=>{r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
const PE=(x,y,a,b)=>{const p=new Path2D();p.ellipse(x,y,a,b,0,0,7);return p},PR=(x,y,w,h,r=0)=>{const p=new Path2D();r=Math.min(r,w/2,h/2);p.moveTo(x+r,y);p.arcTo(x+w,y,x+w,y+h,r);p.arcTo(x+w,y+h,x,y+h,r);p.arcTo(x,y+h,x,y,r);p.arcTo(x,y,x+w,y,r);p.closePath();return p};
const lg=(g,x0,y0,x1,y1,...st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach((c,i)=>Array.isArray(c)?q.addColorStop(c[0],c[1]):q.addColorStop(i/(st.length-1),c));return q};
// 스티커: 흰 테두리 → 남색 테두리 → 색
function sticker(g,L,W,w){g.lineJoin='round';g.lineCap='round';if(W){g.strokeStyle='#fff';g.lineWidth=W;for(const q of L)g.stroke(q[0])}g.strokeStyle='#0d1626';g.lineWidth=w;for(const q of L)g.stroke(q[0]);for(const q of L){g.fillStyle=q[1];g.fill(q[0])}}
function roleIcon(g,r,x,y,u,W='#fff'){g.save();g.translate(x,y);g.scale(u,u);g.fillStyle=g.strokeStyle=W;g.lineWidth=.24;g.lineCap='round';
  if(r==='jet')g.fill(new Path2D('M.15,-.78L-.4,.1H.03L-.15,.78L.4,-.12H-.03Z'));
  else if(r==='laser'){g.beginPath();g.arc(0,0,.46,0,7);g.stroke();g.beginPath();g.moveTo(0,-.85);g.lineTo(0,.85);g.moveTo(-.85,0);g.lineTo(.85,0);g.stroke()}
  else if(r==='cannon'){g.beginPath();g.arc(-.1,.12,.52,0,7);g.fill();g.beginPath();g.moveTo(.27,-.27);g.lineTo(.68,-.68);g.stroke()}
  else g.fill(new Path2D('M-.58,-.62H.58L0,.86Z'));g.restore()}
// ── 말(발끝 가운데 x,y, 키 k). back: 뒤에서 본 모습
function pawnDraw(g,x,y,k,col,role,mode,o={}){
  const rc=role&&RCOL[role],back=o.back,L=[],top=[],c0=col[0],c1=col[1],hz=(c,w)=>lg(g,x-k*w,0,x+k*w,0,[0,darken(c,.12)],[.28,lighten(c,.3)],[.55,c],[1,darken(c,.38)]);
  const base=new Path2D();base.moveTo(x-k*.27,y-k*.14);base.lineTo(x-k*.27,y-k*.05);base.ellipse(x,y-k*.05,k*.27,k*.08,0,Math.PI,0,true);base.lineTo(x+k*.27,y-k*.14);base.closePath();
  L.push([base,hz(c1,.27)],[PE(x,y-k*.14,k*.27,k*.08),mode==='ring'&&rc?rc:lighten(c0,.22)]);
  L.push([new Path2D(`M${x-k*.21},${y-k*.14}Q${x-k*.17},${y-k*.46} ${x-k*.08},${y-k*.6}L${x+k*.08},${y-k*.6}Q${x+k*.17},${y-k*.46} ${x+k*.21},${y-k*.14}Q${x},${y-k*.085} ${x-k*.21},${y-k*.14}Z`),hz(c0,.2)],[PE(x,y-k*.6,k*.13,k*.04),hz(c1,.13)]);
  if(o.glove){const gx0=x+k*.21,gy=y-k*.36;L.push([PE(gx0,gy,k*.085,k*.1),lg(g,gx0-k*.08,gy-k*.1,gx0+k*.08,gy+k*.1,'#c98545','#7d4618')])}
  if(mode==='hat'&&rc&&!back){
    if(role==='jet')for(const q of[-1,1])L.push([new Path2D(`M${x+q*k*.15},${y-k*.88}q${q*k*.1},${-k*.05} ${q*k*.25},${-k*.2}q${-q*k*.02},${k*.12} ${-q*k*.08},${k*.15}q${-q*k*.02},${k*.06} ${-q*k*.17},${k*.09}z`),'#fff']);
    if(role==='cannon'){const p=new Path2D();p.addPath(PR(-k*.055,-k*.25,k*.11,k*.25,k*.03),new DOMMatrix().translate(x,y-k*.94).rotate(-25));L.push([p,'#4b566c'])}
    if(role==='drill')L.push([new Path2D(`M${x-k*.09},${y-k*.94}L${x},${y-k*1.22}L${x+k*.09},${y-k*.94}Z`),lg(g,x-k*.09,0,x+k*.09,0,lighten(rc,.45),rc,darken(rc,.3))])}
  const hx=x-k*.05,hy=y-k*.84,hd=(c)=>{const q=g.createRadialGradient(hx,hy,k*.02,x,y-k*.77,k*.2);q.addColorStop(0,lighten(c,.28));q.addColorStop(.6,c);q.addColorStop(1,darken(c,.2));return q};
  L.push([PE(x,y-k*.77,k*.17,k*.17),hd(back?c1:PSKIN)]);
  const cap=new Path2D();cap.arc(x,y-k*.8,k*.178,Math.PI,0);cap.closePath();L.push([cap,hd(c1)]);
  if(back){L.push([new Path2D(`M${x-k*.178},${y-k*.81}a${k*.178},${k*.13} 0 0 0 ${k*.356},0z`),hd(c1)])}else L.push([PE(x,y-k*.8,k*.205,k*.046),lg(g,0,y-k*.85,0,y-k*.76,lighten(c1,.18),darken(c1,.25))]);
  const W=o.W!=null?o.W:Math.min(k*.12,Math.max(2.2,k*.1)),w=Math.max(1.1,k*.036);sticker(g,L,W,w);
  g.fillStyle='rgba(255,255,255,.38)';g.fill(PE(x-k*.075,y-k*.9,k*.055,k*.026));
  if(!back){g.fillStyle='#1d2433';g.fill(PE(x-k*.06,y-k*.73,k*.022,k*.026));g.fill(PE(x+k*.06,y-k*.73,k*.022,k*.026));g.fillStyle='rgba(240,120,120,.55)';g.fill(PE(x-k*.105,y-k*.68,k*.03,k*.017));g.fill(PE(x+k*.105,y-k*.68,k*.03,k*.017))}
  if(mode==='hat'&&role==='laser'&&!back){g.fillStyle='#2a303c';g.fill(PR(x-k*.14,y-k*.91,k*.28,k*.08,k*.04));g.fillStyle=rc;g.fill(PR(x-k*.115,y-k*.897,k*.095,k*.054,k*.025));g.fill(PR(x+k*.02,y-k*.897,k*.095,k*.054,k*.025))}
  if(mode==='chest'&&rc){g.fillStyle=rc;g.strokeStyle='#0d1626';g.lineWidth=w*.8;const p=PE(x,y-k*.38,k*.088,k*.088);g.fill(p);g.stroke(p);roleIcon(g,role,x,y-k*.38,k*.066)}
  if(o.ump){g.strokeStyle='#15181f';g.lineWidth=Math.max(.8,k*.022);for(const d of[-.75,-.69]){g.beginPath();g.moveTo(x-k*.12,y+k*d);g.lineTo(x+k*.12,y+k*d);g.stroke()}for(const d of[-.035,.035]){g.beginPath();g.moveTo(x+k*d,y-k*.79);g.lineTo(x+k*d,y-k*.63);g.stroke()}}}
const kBucket=k=>k<30?40:k<60?80:k<130?150:340;
// 말 스프라이트: 정해진 크기 몇 가지로 그려 두고 늘려 씀. 발끝이 (x,y)
function pawnSpr(x,y,k,q){const b=kBucket(k*gx.scale()/2)/1,z=60,key='pw'+q.col[0]+(q.role||'')+(q.mode||'')+(q.glove?'g':'')+(q.back?'b':'')+(q.ump?'u':'')+b;
  const s=gx.sprite(key,z*.9,z*1.4,(g)=>pawnDraw(g,z*.45,z*1.32,z,q.col,q.role,q.mode,q),{abs:b/z*2.2});const f=k/z;gx.img(s,x-z*.45*f,y-z*1.32*f,z*.9*f,z*1.4*f)}
const UMPC=['#39414f','#15181f'];
function umpSpr(x,y,k,call){const z=60,key='um'+(call||'');const s=gx.sprite(key+kBucket(k*gx.scale()/2),z*1.4,z*1.5,g=>{const X=z*.7,Y=z*1.42,L=[],arm=(q,a,l=.3)=>{const m=new DOMMatrix().translate(X+q*z*.12,Y-z*.5).rotate(a),p=new Path2D(),h=new Path2D();p.addPath(PR(-z*.05,-z*.04,z*.1,z*l,z*.05),m);h.addPath(PE(0,z*l,z*.06,z*.06),m);L.push([p,UMPC[0]],[h,PSKIN])};
    if(call==='safe'){arm(-1,90);arm(1,-90)}else if(call==='out'){arm(-1,18);arm(1,-138,.4)}else{arm(-1,16);arm(1,-16)}sticker(g,L,z*.1,z*.036);pawnDraw(g,X,Y,z,UMPC,null,null,{ump:1})},{abs:kBucket(k*gx.scale()/2)/z*2.2});const f=k/z;gx.img(s,x-z*.7*f,y-z*1.42*f,z*1.4*f,z*1.5*f)}
const ballSpr=()=>gx.sprite('ball',40,40,g=>{const q=g.createRadialGradient(15,13,2,20,20,19);q.addColorStop(0,'#fff');q.addColorStop(.7,'#eef1f6');q.addColorStop(1,'#b9c2d2');g.fillStyle=q;g.strokeStyle='#14213a';g.lineWidth=2.4;g.beginPath();g.arc(20,20,17.5,0,7);g.fill();g.stroke();g.strokeStyle='#e0132c';g.lineWidth=2.2;for(const d of[-1,1]){g.beginPath();g.arc(20+d*22,20,15.5,d>0?2.35:-.78,d>0?3.93:.78);g.stroke();g.lineWidth=1.3;for(let i=-2;i<=2;i++){const a=(d>0?Math.PI:0)+i*.28,x=20+d*22+Math.cos(a)*15.5,y=20+Math.sin(a)*15.5;g.beginPath();g.moveTo(x-2.6,y-1);g.lineTo(x+2.6,y+1);g.stroke()}g.lineWidth=2.2}},{q:2});
const drawBall=(x,y,r,rot=0,a=1)=>gx.at(x,y,{r:rot,a},()=>gx.img(ballSpr(),-r,-r,r*2,r*2));
// ── 타석의 타자(뒷모습)와 배트. 우타 기준(왼쪽에 서서 오른쪽으로 스윙), 좌타는 화면 반전
function batterSpr(col,role,mode){return gx.sprite('bt'+col[0]+role+mode,300,470,g=>{g.fillStyle='rgba(0,0,0,.28)';g.fill(PE(140,446,130,22));pawnDraw(g,140,450,400,col,role,mode==='hat'?null:mode,{back:1,W:15});if(mode==='hat'&&role){g.fillStyle=RCOL[role];g.strokeStyle='#0d1626';g.lineWidth=6;const p=PE(140,142,24,24);g.stroke(p);g.fill(p);roleIcon(g,role,140,142,17)}
    g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=3;g.beginPath();g.moveTo(140,215);g.lineTo(140,385);g.stroke()},{q:1})}
const armSpr=col=>gx.sprite('ar'+col[0],150,120,g=>{const L=[[new Path2D('M14,96C40,96 88,74 112,38L134,54C118,98 62,122 22,116Z'),lg(g,20,110,130,40,darken(col[0],.2),col[0],lighten(col[0],.15))]];sticker(g,L,0,7)});
const batSpr=()=>gx.sprite('bat',60,300,g=>{const p=new Path2D('M24,286C24,250 25,200 20,140C14,90 12,60 14,30C15,10 45,10 46,30C48,60 46,90 40,140C35,200 36,250 36,286Z');sticker(g,[[p,lg(g,10,0,50,0,'#f2c48a','#d79b58','#8f5c28')],[PR(19,280,22,10,5),'#7c4e22']],0,6);g.fillStyle='rgba(255,255,255,.4)';g.fill(PR(20,36,5,90,3));g.fillStyle='#2a303c';g.globalAlpha=.75;g.fill(PR(24.5,226,11,52,4))});
const handSpr=()=>gx.sprite('hand',60,70,g=>sticker(g,[[PE(30,44,21,19),lg(g,10,25,50,60,'#fff','#c9d2df')],[PE(28,22,20,18),lg(g,10,5,50,40,'#fff','#d5dce7')]],0,6));

// ── 좌/우타·좌/우투 문양(60×25)
function markDraw(g,hand,pit){const L=hand==='L'||hand==='좌',N='#1d2a44',D='#9aa3b5',box=(d,on)=>{const p=new Path2D(d);g.lineJoin='round';if(on){g.fillStyle=N;g.fill(p)}g.strokeStyle=on?N:D;g.lineWidth=on?1.8:1.6;g.stroke(p)};
  if(pit){box('M3,3 H21 V15.5 L3,22 Z',L);box('M57,3 H39 V15.5 L57,22 Z',!L);g.fillStyle='#fff';g.strokeStyle=N;g.lineWidth=1.5;const p=PR(23.5,5,13,5.6,.6);g.fill(p);g.stroke(p);return}
  box('M3,22 L3,3 L21,9.5 L21,22 Z',L);box('M57,22 L57,3 L39,9.5 L39,22 Z',!L);g.strokeStyle=N;g.lineWidth=1.1;let p=new Path2D('M23.5,21 V23 H36.5 V21 Z');g.fillStyle='#c9ced8';g.fill(p);g.stroke(p);p=new Path2D('M23.5,21 H36.5 V13.5 L30,7 L23.5,13.5 Z');g.fillStyle='#fff';g.lineWidth=1.5;g.fill(p);g.stroke(p)}
// ── 선수·투수 카드. 폭 80 기준으로 그림(1em = 10), 비율 5:7
const CW=80,CH=112;
function artBg(g,W,H,rc){const q=g.createRadialGradient(W/2,H*.42,4,W/2,H*.42,H*.8);q.addColorStop(0,cardMix('#4a5d85',rc,.4));q.addColorStop(.55,cardMix('#26334f',rc,.18));q.addColorStop(1,'#111827');g.fillStyle=q;g.fillRect(0,0,W,H);g.save();g.translate(W/2,H*.44);for(let i=0;i<24;i++){g.rotate(Math.PI/12);g.fillStyle=`rgba(255,255,255,${i%2?.05:.09})`;g.beginPath();g.moveTo(0,0);g.lineTo(H*1.2,-H*.055);g.lineTo(H*1.2,H*.055);g.fill()}g.restore();
  const v=g.createLinearGradient(0,H*.6,0,H);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(5,10,22,.55)');g.fillStyle=v;g.fillRect(0,0,W,H)}
function artBat(g,W,H,k){const P=PLAYERS[k],s=H*.9,cx=W/2,fy=H*1.02,L=P.bat==='좌'?-1:1,bx=cx+L*s*.12,by=fy-s*.3;artBg(g,W,H,RCOL[P.c]);
  g.save();g.translate(bx,by);g.rotate(L*.56);sticker(g,[[new Path2D(`M${-s*.025},${s*.05}L${-s*.03},${-s*.3}Q${-s*.05},${-s*.55} ${-s*.05},${-s*.7}A${s*.05},${s*.05} 0 0 1 ${s*.05},${-s*.7}Q${s*.05},${-s*.55} ${s*.03},${-s*.3}L${s*.025},${s*.05}Z`),lg(g,-s*.05,0,s*.05,0,'#f3c78e','#d79b58','#8f5c28')]],s*.08,s*.03);g.restore();
  pawnDraw(g,cx,fy,s,['#f4f7fc','#2a3a5e'],P.c,'chest');sticker(g,[[PE(bx+L*s*.07,by-s*.02,s*.055,s*.055),PSKIN]],0,s*.026)}
function artPit(g,W,H,k){const P=PCARDS[k],s=H*.9,cx=W/2,fy=H*1.02,L=P.hand==='L'?-1:1;artBg(g,W,H,'#6d8fd6');g.fillStyle='rgba(165,105,62,.8)';g.fill(PE(cx,fy,s*.62,s*.12));
  pawnDraw(g,cx,fy,s,['#f4f7fc','#2a3a5e'],null,null);const bx=cx+L*s*.29,by=fy-s*.88,a=new Path2D(`M${cx+L*s*.13},${fy-s*.5}Q${cx+L*s*.32},${fy-s*.6} ${bx},${by+s*.06}`);g.lineCap='round';g.strokeStyle='#0d1626';g.lineWidth=s*.135;g.stroke(a);g.strokeStyle='#eef2f8';g.lineWidth=s*.09;g.stroke(a);
  sticker(g,[[PE(cx-L*s*.25,fy-s*.42,s*.1,s*.12),lg(g,cx-L*s*.25-s*.1,0,cx-L*s*.25+s*.1,0,'#c98545','#7d4618')]],0,s*.03);const r=s*.085;sticker(g,[[PE(bx,by,r,r),'#fff']],0,s*.028);g.strokeStyle='#e0132c';g.lineWidth=s*.02;for(const d of[-1,1]){g.beginPath();g.arc(bx+d*r*1.1,by,r*.8,d>0?2.4:-.7,d>0?3.9:.7);g.stroke()}}
function cardFrame(g,o={}){const N='#1d2a44';g.save();rr(g,0,0,CW,CH,6.5);g.fillStyle=N;g.fill();rr(g,1.2,1.2,CW-2.4,CH-2.4,5.6);g.fillStyle=o.rim||lg(g,0,0,CW,CH,'#ffffff','#aeb9cb','#eef2f8','#8d99ae');g.fill();rr(g,2.9,2.9,CW-5.8,CH-5.8,4.2);g.fillStyle=N;g.fill();rr(g,4,4,CW-8,CH-8,3.4);g.fillStyle=lg(g,0,0,CW*.6,CH,'#fffdf7','#ece6d8');g.fill();g.restore()}
function playerCardDraw(g,k,pit){const P=pit?PCARDS[k]:PLAYERS[k],N='#1d2a44',rc=pit?'#22355c':RCOL[P.c];cardFrame(g);
  const ax=6.6,ay=23,aw=CW-13.2,ah=65;g.save();rr(g,ax,ay,aw,ah,2.4);g.clip();g.translate(ax,ay);(pit?artPit:artBat)(g,aw,ah,k);g.restore();rr(g,ax,ay,aw,ah,2.4);g.strokeStyle=N;g.lineWidth=1.3;g.stroke();
  // 이름 띠
  g.save();g.translate(CW/2,13.4);g.transform(1,0,-.158,1,0,0);const nw=CW-17;rr(g,-nw/2+1.3,-7.2+1.5,nw,14.4,1.4);g.fillStyle=N;g.fill();rr(g,-nw/2,-7.2,nw,14.4,1.4);g.fillStyle='#fffdf7';g.fill();g.lineWidth=1.3;g.strokeStyle=N;g.stroke();
  let fs=12.2;g.font=`700 ${fs}px Isamanru,"Noto Sans KR",sans-serif`;const tw=g.measureText(P.n).width;if(tw>nw-6){fs*=(nw-6)/tw;g.font=`700 ${fs}px Isamanru,"Noto Sans KR",sans-serif`}g.transform(1,0,-.052,1,0,0);g.fillStyle='#111a2c';g.textAlign='center';const m=g.measureText('가');g.fillText(P.n,0,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);g.restore();
  // 아래 줄: 좌우 문양, 역할군(투수는 '투수')
  const by=91.3,bh=13;rr(g,6.6,by,32.4,bh,2.8);g.fillStyle='#fffdf7';g.fill();g.lineWidth=1.3;g.strokeStyle=N;g.stroke();g.save();g.translate(9.2,by+1);g.scale(.453,.453);markDraw(g,pit?P.hand:P.bat,pit);g.restore();
  g.font='700 6.9px GMarketSans,"Noto Sans KR",sans-serif';const t=pit?'투수':CLS[P.c].n,w=g.measureText(t).width+15.5,x=CW-6.6-w;rr(g,x,by+.8,w,bh-1.6,2.8);g.fillStyle=lg(g,0,by,0,by+bh,lighten(rc,.18),darken(rc,.08));g.fill();g.stroke();
  if(pit){g.fillStyle='#fff';g.fill(PE(x+6.6,by+bh/2,3.2,3.2));g.strokeStyle='#e0132c';g.lineWidth=.8;for(const d of[-1,1]){g.beginPath();g.arc(x+6.6+d*3.6,by+bh/2,2.6,d>0?2.4:-.7,d>0?3.9:.7);g.stroke()}}else roleIcon(g,P.c,x+6.6,by+bh/2,3.9);
  g.fillStyle='#fff';g.textAlign='left';const m2=g.measureText('가');g.fillText(t,x+11.8,by+bh/2+(m2.actualBoundingBoxAscent-m2.actualBoundingBoxDescent)/2)}
// 선수/투수 카드를 폭 w로. o: dim 흐리게, on 고른 테두리, sh 그림자
function drawPCard(k,x,y,w,o={}){const pit=!!PCARDS[k],h=w*1.4,f=w/CW;if(!gx.seen(x-6,y-6,w+12,h+12))return;if(o.sh!==0)gx.rect(x+1,y+3,w-2,h,{r:6*f,c:'#050b18',soft:7,a:.4*(o.dim?.4:1)});if(o.on)gx.rect(x-3.5,y-3.5,w+7,h+7,{r:6.5*f+3.5,c:PAL.navy,b:PAL.gold,bw:3.2});
  const s=gx.sprite('pc'+k,CW,CH,g=>playerCardDraw(g,k,pit),{q:f,lazy:1});if(s)gx.img(s,x,y,w,h,{a:o.dim?.38:1});else gx.rect(x,y,w,h,{r:6*f,c:'#e6edf8',b:PAL.navy2,bw:2,a:.7})}
// 파일로 바로 열면(file://) 그림을 텍스처로 읽을 수 없어 로고를 건너뜀
const LOGO={};if(location.protocol!=='file:')for(const k of['icon','text']){const i=new Image();i.onload=()=>{LOGO[k]=i;ui.inval()};i.src=`assets/logo-${k}.webp`}
function drawBack(x,y,w,o={}){const h=w*1.4,f=w/CW;gx.rect(x+1,y+3,w-2,h,{r:6*f,c:'#050b18',soft:7,a:.4});const s=gx.sprite('back'+(LOGO.icon&&LOGO.text?1:0),CW,CH,g=>{cardFrame(g);rr(g,5.4,5.4,CW-10.8,CH-10.8,2.6);g.save();g.clip();const q=g.createRadialGradient(CW/2,CH*.45,4,CW/2,CH*.45,70);q.addColorStop(0,'#2f62b8');q.addColorStop(1,'#0b2152');g.fillStyle=q;g.fillRect(0,0,CW,CH);g.strokeStyle='rgba(255,255,255,.09)';g.lineWidth=4;for(let i=-12;i<20;i++){g.beginPath();g.moveTo(i*11,0);g.lineTo(i*11+CH,CH);g.moveTo(i*11,CH);g.lineTo(i*11+CH,0);g.stroke()}g.restore();rr(g,8,8,CW-16,CH-16,2);g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=.9;g.stroke();
    if(LOGO.icon)g.drawImage(LOGO.icon,CW/2-21,17,42,42*252/200);if(LOGO.text)g.drawImage(LOGO.text,CW/2-30,76,60,60*LOGO.text.height/LOGO.text.width)},{q:f});gx.img(s,x,y,w,h)}
// ── 스윙 카드 모양(3×3): 진한 칸 금색, 연한 칸 옅은 금색
function miniDraw(g,p,u){const G0=u*.09;rr(g,0,0,u*3+G0*4,u*3+G0*4,u*.3);g.fillStyle='#16233f';g.fill();p.forEach((row,y)=>[...row].forEach((ch,x)=>{const X=G0+x*(u+G0),Y=G0+y*(u+G0);rr(g,X,Y,u,u,u*.16);g.fillStyle=ch==='D'?lg(g,0,Y,0,Y+u,'#ffd94a','#f0a400'):ch==='L'?lg(g,0,Y,0,Y+u,'#fff3c4','#ecd58a'):'#2a3b60';g.fill();if(ch==='D'){g.strokeStyle='#fff6d2';g.lineWidth=u*.07;rr(g,X+u*.08,Y+u*.08,u*.84,u*.84,u*.12);g.stroke()}}))}
function drawMini(k,x,y,sz,p){const u=20,W=u*3+u*.09*4,s=gx.sprite('mn'+k+(p?p.join(''):''),W,W,g=>miniDraw(g,p||CARDS[k].p,u),{q:sz/W});gx.img(s,x,y,sz,sz)}
// 손에 드는 카드(폭 84 × 높이 116): 스윙·구종 공용 틀
const HW=84,HH=116;
function handFrame(g,c){g.fillStyle='#101c33';rr(g,0,0,HW,HH,10);g.fill();rr(g,2,2,HW-4,HH-4,8.4);g.fillStyle='#fff';g.fill();rr(g,4.2,4.2,HW-8.4,HH-8.4,6.6);g.fillStyle=lg(g,0,0,0,HH,c[0],c[1]);g.fill();g.save();rr(g,4.2,4.2,HW-8.4,HH-8.4,6.6);g.clip();g.fillStyle='rgba(255,255,255,.09)';for(let i=-4;i<9;i++){g.beginPath();g.moveTo(i*16,0);g.lineTo(i*16+8,0);g.lineTo(i*16-34,HH);g.lineTo(i*16-42,HH);g.fill()}g.restore()}
const ctext=(g,t,x,y,s,c,o={})=>{g.font=`${o.w||700} ${s}px ${o.f||'GMarketSans'},"Noto Sans KR",sans-serif`;const w=g.measureText(t).width;if(o.max&&w>o.max){s*=o.max/w;g.font=`${o.w||700} ${s}px ${o.f||'GMarketSans'},"Noto Sans KR",sans-serif`}g.textAlign='center';const m=g.measureText('가'),b=y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;if(o.st){g.lineJoin='round';g.strokeStyle=o.st;g.lineWidth=o.sw;g.strokeText(t,x,b)}g.fillStyle=c;g.fillText(t,x,b)};
const swingSpr=k=>gx.sprite('sc'+k,HW,HH,g=>{const C=CARDS[k];handFrame(g,C.tmp?['#8d98ad','#55617a']:['#2f86ee','#0a3f94']);g.save();g.translate(14,14);const u=(HW-28)/3.36;miniDraw(g,C.p,u);g.restore();rr(g,8,HH-37,HW-16,26,5);g.fillStyle='#fffdf7';g.fill();ctext(g,C.n,HW/2,HH-24,15,'#14213a',{max:HW-24})},{q:1.15});
const MV=['↓','←','→'];
function pitchSpr(k,e,hd,ch){const P=PITCHES[k],TC=[null,['#ff5a6b','#a80019'],['#ffb02e','#b65f00'],['#4aa8ff','#0a4aa6']][P.t];return gx.sprite('ph'+k+e.up+','+e.arm+(ch?'c':''),HW,HH,g=>{handFrame(g,TC);ctext(g,P.n,HW/2,17,15,'#fff',{max:HW-18,st:'#101c33',sw:3.6});
  const u=10.4,x0=HW/2-u*2.5,y0=28;rr(g,x0-3,y0-3,u*5+6,u*5+6,4);g.fillStyle='#16233f';g.fill();for(let r=0;r<5;r++)for(let c=0;c<5;c++){rr(g,x0+c*u+.6,y0+r*u+.6,u-1.2,u-1.2,1.6);g.fillStyle=r>=1&&r<=3&&c>=1&&c<=3?'#c9d8ef':'#50648c';g.fill()}
  const q=(r,c)=>[x0+(c+.5)*u,y0+(r+.5)*u],a=q(1,2),b=q(1+e.up,2+e.arm);g.strokeStyle='#14213a';g.lineWidth=2;g.setLineDash([3,2.4]);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();g.setLineDash([]);g.beginPath();g.arc(...a,u*.42,0,7);g.strokeStyle='#14213a';g.lineWidth=3.2;g.stroke();g.strokeStyle='#fff';g.lineWidth=1.6;g.stroke();g.beginPath();g.arc(...b,u*.36,0,7);g.fillStyle='#ea0029';g.fill();g.strokeStyle='#fff';g.lineWidth=1.3;g.stroke();
  rr(g,8,HH-29,HW-16,18.5,4.5);g.fillStyle='#fffdf7';g.fill();ctext(g,`${SPD[P.t]} · ${mv(e)}`,HW/2,HH-19.6,11,ch?'#d6001f':'#14213a',{max:HW-22})},{q:1.15})}

// ── 구장: 하늘은 따로, 관중석부터 아래는 한 장(투명 배경). 화면 좌표(폭 400)의 창 [x0,y0,x1,y1]을 그림
const WALLP=(()=>{const wl=[],wr=[];for(let r=-.5;r<=5.31;r+=.581)wl.push([.866*r-4.58,2.933+.5*r,-.5,.866]);for(let q=.271;q<=5.5;q+=.581)wr.push([.866*(q+5)-4.08,5.433-.5*q,.5,.866]);wl[wl.length-1][2]=0;wl[wl.length-1][3]=1;return[[-6.4,1.1,-.8,.6],[-5.5,2.1,-.7,.7],...wl,...wr,[5.5,2.1,.7,.7],[6.4,1.1,.8,.6]]})();
const wallAt=(i,o,h,c)=>{const p=WALLP[i];return P3(p[0]+p[2]*o,p[1]+p[3]*o,h,c)};
const ROWS=c=>c===CAMS.bat?{n:7,h0:.62,dh:.2,o0:.12,dO:.3,wh:.5}:{n:6,h0:.5,dh:.2,o0:.1,dO:.3,wh:.4};
function stadiumDraw(g,c,win,dark){
  const[x0,y0,x1,y1]=win,R=ROWS(c),n=WALLP.length,bat=c===CAMS.bat;let sd=9;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const band=(a,ha,b,hb,f)=>{g.beginPath();for(let i=0;i<n;i++){const p=wallAt(i,a,ha,c);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}for(let i=n-1;i>=0;i--){const p=wallAt(i,b,hb,c);g.lineTo(p[0],p[1])}g.closePath();g.fillStyle=f;g.fill()},line=(a,h,col,w)=>{g.beginPath();for(let i=0;i<n;i++){const p=wallAt(i,a,h,c);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.strokeStyle=col;g.lineWidth=w;g.lineJoin='round';g.stroke()};
  // 조명탑
  for(const i of bat?[3,9,16,22]:[3,22]){const p=wallAt(i,R.o0+R.n*R.dO,R.h0+R.n*R.dh,c),t=wallAt(i,R.o0+R.n*R.dO,R.h0+R.n*R.dh+(bat?1.5:1.35),c),s=p[2],w=s*.95,h=s*.42;g.fillStyle=lg(g,p[0]-s*.06,0,p[0]+s*.06,0,'#8fa0ba','#46546c');g.fillRect(p[0]-s*.05,t[1],s*.1,p[1]-t[1]+4);rr(g,p[0]-w/2,t[1]-h,w,h,s*.05);g.fillStyle='#26334d';g.fill();for(let a=0;a<5;a++)for(let b=0;b<2;b++){g.fillStyle=dark?'#fffbe0':'#ffffff';g.beginPath();g.arc(p[0]-w/2+w*(a+.5)/5,t[1]-h+h*(b+.5)/2,s*.075,0,7);g.fill()}}
  // 관중석
  const top=R.h0+R.n*R.dh,oT=R.o0+R.n*R.dO;band(oT,top-.02,oT,top+.26,lg(g,0,wallAt(12,oT,top+.26,c)[1],0,wallAt(1,oT,top,c)[1],dark?'#1d4384':'#2f7be0',dark?'#0f2a59':'#0b4da8'));line(oT,top+.26,dark?'#4e78c4':'#ffffff',bat?1.6:1.3);
  for(let k=R.n-1;k>=0;k--){const o=R.o0+k*R.dO,h=R.h0+k*R.dh;band(o,h,o+R.dO,h,dark?'#33476f':'#a9b9d6');band(o,h-R.dh,o,h,dark?'#25365a':'#8496ba');line(o,h,dark?'#4a6190':'#c6d2e8',.7)}
  band(0,0,0,R.h0-.0,dark?'#1a2a4a':'#6b7ea6');
  // 땅
  const Y=Z=>P3(0,Z,0,c)[1],far=P3(0,5.6,0,c)[1];g.beginPath();for(let i=0;i<n;i++){const p=wallAt(i,0,0,c);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.lineTo(x1+60,y1+10);g.lineTo(x0-60,y1+10);g.closePath();g.fillStyle=lg(g,0,far,0,y1,...(dark?['#1f5a38','#1b4f33','#123a27']:['#3f9a50','#35874a','#256a3a']));g.fill();
  // 파울 지역 잔디 결
  g.save();g.clip();for(let i=-14;i<14;i++){if(i&1)continue;const a=P3(i*.9,6,0,c),b=P3((i+1)*.9,6,0,c),d=P3((i+1)*.42,-c.d+.25,0,c),e=P3(i*.42,-c.d+.25,0,c);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(d[0],d[1]);g.lineTo(e[0],e[1]);g.fillStyle=dark?'rgba(255,255,255,.022)':'rgba(255,255,255,.045)';g.fill()}g.restore();
  // 담장
  band(0,0,0,R.wh,lg(g,0,wallAt(12,0,R.wh,c)[1],0,wallAt(2,0,0,c)[1],dark?'#0f4a37':'#157a4c',dark?'#0a3227':'#0d5838'));line(0,R.wh,'#0b2a1e',bat?6:4.6);line(0,R.wh,'#ffd21f',bat?3.4:2.6);
  // 홈 둘레 흙
  const dirtA=dark?'#8f6641':'#cf9a62',dirtB=dark?'#7f5936':'#bf8a53',cir=(X,Z,r,f)=>{g.beginPath();for(let i=0;i<=48;i++){const a=i/48*6.2832,z=Math.max(-c.d+.16,Z+Math.sin(a)*r),p=P3(X+Math.cos(a)*r,z,0,c);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.closePath();g.fillStyle=f;g.fill()};
  cir(0,bat?0:.12,bat?1.15:.62,lg(g,0,Y(1),0,y1,dirtB,dirtA,dark?'#6f4d2f':'#b57f49'));
  // 육각 칸: 위쪽 밝은 선, 아래쪽 어두운 선으로 도톰하게
  const cells=[];for(let q=0;q<=FS;q++)for(let r=0;r<=FS;r++)cells.push([q,r]);cells.sort((a,b)=>wp(b)[1]-wp(a)[1]);
  for(const p of cells){const[x,z]=wp(p);if(z+c.d<.35)continue;const dirt=hd(p,BASES[0])<=5,s=(p[0]-p[1]+20)%2,R0=.2887,pt=i=>P3(x+R0*Math.cos(i*Math.PI/3),z+R0*Math.sin(i*Math.PI/3),0,c),P=[0,1,2,3,4,5].map(pt);
    g.beginPath();P.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();const c0=dirt?(s?dirtA:dirtB):(dark?(s?'#2f7a4c':'#296d43'):(s?'#5cbb62':'#4dab56'));g.fillStyle=c0;g.fill();const e=Math.max(.7,P3(x,z,0,c)[2]*.014);g.lineWidth=e;g.strokeStyle=darken(c0,.25);g.stroke();
    g.beginPath();g.moveTo(P[3][0]+e,P[3][1]);g.lineTo(P[2][0]+e*.5,P[2][1]+e);g.lineTo(P[1][0]-e*.5,P[1][1]+e);g.lineTo(P[0][0]-e,P[0][1]);g.strokeStyle=lighten(c0,dark?.14:.3);g.globalAlpha=.75;g.stroke();g.globalAlpha=1;
    if(dirt)for(let i=0;i<9;i++){const a=P3(x+(rn()-.5)*.42,z+(rn()-.5)*.4,0,c);g.fillStyle=rn()<.5?'rgba(255,240,210,.2)':'rgba(70,40,15,.18)';g.fillRect(a[0],a[1],e*.9,e*.6)}}
  // 선, 마운드, 베이스
  const H=wp(BASES[0]),ln=(a,b,w,col)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),nx=-dz/L*w/2,nz=dx/L*w/2,az=Math.max(-c.d+.2,a[1]),K=z=>Math.min(1,(z+c.d)/(bat?1.6:1)),ka=K(az),kb=K(b[1]),q=[[a[0]+nx*ka,az+nz*ka],[b[0]+nx*kb,b[1]+nz*kb],[b[0]-nx*kb,b[1]-nz*kb],[a[0]-nx*ka,az-nz*ka]].map(p=>P3(p[0],p[1],0,c));g.beginPath();q.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=col;g.fill()};
  for(const e of[[0,0],[FS,FS]]){const E=wp(e);ln([H[0]+(E[0]>0?.12:-.12),H[1]+.07],[E[0]+Math.sign(E[0])*.35,E[1]+.2],.045,'#fdfdf8')}
  for(let i=bat?1:0;i<(bat?3:4);i++)ln(wp(BASES[i]),wp(BASES[(i+1)%4]),.03,'rgba(255,255,255,.3)');
  if(!bat)for(const q of[-1,1]){const a=q*.2,b=q*.46,z0=-.2,z1=.3;for(const s of[[[a,z0],[a,z1]],[[b,z0],[b,z1]],[[a,z1],[b,z1]],[[a,z0],[b,z0]]])ln(s[0],s[1],.02,'rgba(255,255,255,.8)')}
  const M=wp(FIELD.P[2]),m=P3(M[0],M[1],0,c),mr=m[2]*.4;g.fillStyle='rgba(60,32,10,.25)';g.fill(PE(m[0]+mr*.08,m[1]+mr*.1,mr*1.04,mr*(bat?.32:.4)));const mg=g.createRadialGradient(m[0]-mr*.3,m[1]-mr*.25,2,m[0],m[1],mr);mg.addColorStop(0,dark?'#b98a5c':'#edbd85');mg.addColorStop(1,dark?'#8a6240':'#cb965d');g.fillStyle=mg;g.fill(PE(m[0],m[1],mr,mr*(bat?.29:.37)));g.fillStyle='#fff';g.fill(PR(m[0]-mr*.2,m[1]-mr*.045,mr*.4,mr*.08,1));
  BASES.forEach((b,i)=>{const[X,Z]=wp(b);if(!i&&bat)return;const d=.13,q=i?[[X,Z+d],[X+d,Z],[X,Z-d],[X-d,Z]]:[[X-d,Z+.06],[X+d,Z+.06],[X+d,Z-.04],[X,Z-.12],[X-d,Z-.04]],pg=(h,f)=>{g.beginPath();q.forEach((p,j)=>{const a=P3(p[0],p[1],h,c);j?g.lineTo(a[0],a[1]):g.moveTo(a[0],a[1])});g.closePath();g.fillStyle=f;g.fill()};pg(-.015,'rgba(40,22,8,.35)');pg(0,'#aeb7c6');pg(i?.03:.012,'#ffffff')});
  // 가장자리 어둡게
  const v=g.createRadialGradient(200,y0+(y1-y0)*.52,120,200,y0+(y1-y0)*.52,(y1-y0)*.72);v.addColorStop(0,'rgba(6,14,32,0)');v.addColorStop(1,`rgba(6,14,32,${dark?.5:.3})`);g.globalCompositeOperation='source-atop';g.fillStyle=v;g.fillRect(x0-5,y0-5,x1-x0+10,y1-y0+10);g.globalCompositeOperation='source-over'}
// 관중 자리(카메라마다 한 번 계산): [화면 x, y, 크기, 위상, 색 번호]
const FANC=['#f0485a','#fff2c9','#4f8fe8','#ffffff','#f6ab36','#35b377','#ea0029','#9cc3ff'],FANS={};
function fansOf(c){const id=c===CAMS.bat?'b':'d';if(FANS[id])return FANS[id];const R=ROWS(c),L=[];let sd=77;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let k=R.n-1;k>=0;k--){const o=R.o0+(k+.35)*R.dO,h=R.h0+k*R.dh;let ac=0;for(let i=0;i<WALLP.length-1;i++){const a=WALLP[i],b=WALLP[i+1],A=[a[0]+a[2]*o,a[1]+a[3]*o],B=[b[0]+b[2]*o,b[1]+b[3]*o],D=Math.hypot(B[0]-A[0],B[1]-A[1]);let s=ac;for(;s<D;s+=.165){if(rn()<.13)continue;const f=s/D,p=P3(A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f,h,c);if(p[0]>-190&&p[0]<590)L.push([p[0],p[1],p[2]*.155,rn()*6.28,rn()*FANC.length|0,rn()<.12])}ac=s-D}}return FANS[id]=L}
const fanSpr=i=>gx.sprite('fan'+i,16,22,g=>{const c=FANC[i];g.fillStyle='#1a2743';g.beginPath();g.arc(8,6,4.6,0,7);g.fill();rr(g,2,9,12,13,4);g.fill();g.fillStyle=c;rr(g,3,10,10,13,3.4);g.fill();g.fillStyle=i%3?'#f3cda4':'#c98f63';g.beginPath();g.arc(8,6,3.7,0,7);g.fill();g.fillStyle=i%2?c:'#22355c';g.beginPath();g.arc(8,5,3.7,Math.PI,0);g.fill()},{q:.5});
const cloudSpr=()=>gx.sprite('cloud',120,50,g=>{g.fillStyle='#ffffff';for(const[x,y,a,b]of[[34,32,26,14],[60,22,28,19],[88,31,25,14],[62,36,44,11]]){g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()}},{q:1});
// 무대 배경: 하늘 + 구름/별 + 구장 + 관중. 좌표는 화면 좌표(폭 400), 호출 전에 gx가 그 좌표계로 맞춰져 있어야 함
function drawStadium(c,win,o={}){const dark=THEME()==='dark',id=c===CAMS.bat?'b':'d',[x0,y0,x1,y1]=win,W=x1-x0,H=y1-y0,t=gx.t;
  gx.rect(x0,y0,W,H,{c:dark?'#060d22':'#2f8df0',c2:dark?'#3a63a8':'#dff2ff'});const hz=wallAt(12,ROWS(c).o0+ROWS(c).n*ROWS(c).dO,ROWS(c).h0+ROWS(c).n*ROWS(c).dh,c)[1];
  gx.rect(x0,hz-130,W,170,{c:dark?'#2b559a00':'#bfe4ff00',c2:dark?'#6f9ee8':'#ffffff',a:.55});
  if(dark)for(let i=0;i<46;i++){const x=x0+((i*97.3)%W),y=y0+((i*53.7)%(Math.max(60,hz-y0-30)));gx.rect(x,y,1.5,1.5,{r:.8,c:'#fff',a:.35+.45*Math.abs(Math.sin(t*1.3+i*2.1))})}
  else for(const[a,b,s,v]of[[.1,.18,1,5],[.62,.08,.8,3.4],[.35,.5,.7,6.5],[.85,.42,1.15,4.2]]){const w=120*s,x=x0-w+((a*(W+w*2)+t*v)%(W+w*2)),y=y0+(hz-y0)*b;gx.img(cloudSpr(),x,y,w,50*s,{a:.85})}
  const sc=o.px||gx.scale(),k=Math.min(o.fine?1.35:1,4096/(Math.max(W,H)*sc)),pw=Math.round(W*sc*k),ph=Math.round(H*sc*k),b=gx.bigTex(`st${id}${dark?1:0}${pw}x${ph}`,pw,ph,g=>{g.scale(pw/W,ph/H);g.translate(-x0,-y0);stadiumDraw(g,c,win,dark)});if(o.warm)return;gx.img(b,x0,y0,W,H);
  const F=fansOf(c),ch=o.cheer||0,sp=2.2+ch*7;for(const q of F){const z=q[2],w=z*1.45;if(q[0]<x0-9||q[0]>x1+9)continue;const y=q[1]-Math.max(0,Math.sin(t*sp+q[3]))*z*(q[5]?.35:.12)*(1+ch*3);gx.img(fanSpr(q[4]),q[0]-w/2,y-z*1.85,w,z*2,dark?{tint:'#a9b6d6'}:undefined)}
  // 조명 빛
  const R=ROWS(c);for(const i of id==='b'?[3,9,16,22]:[3,22]){const p=wallAt(i,R.o0+R.n*R.dO,R.h0+R.n*R.dh+1.55,c);gx.glow(p[0],p[1],p[2]*(dark?2.6:1.3),'#fff6cf',(dark?.6:.22)*(.93+.07*Math.sin(t*3+i)))}}
