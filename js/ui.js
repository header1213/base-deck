// 화면 도구(gfx.js 위): 터치·끌기·스크롤, 움직임 값, 버튼·판·여러 색 글(서식 글)·표·입력칸
// 매 프레임 화면 전체를 처음부터 다시 그림. 그리면서 누를 수 있는 자리(hit)를 등록하고, 손가락이 닿으면 맨 위 자리를 찾아 실행
const PAL={ink:'#14213a',mut:'#5d6b83',navy:'#101c33',navy2:'#1d2a44',line:'#d3dcea',blue:'#0b56b8',red:'#ea0029',gold:'#ffce2e',cream:'#fbf8f1',ok:'#12915a',paper:'#ffffff',paper2:'#e9eff8'};
const ui=(()=>{
  const an=new Map(),born=new Map(),scr=new Map();let hits=[],scrs=[],frame=0,P=null,need=true,hot=0;
  const inv=m=>{const d=m[0]*m[3]-m[1]*m[2]||1e-9;return[m[3]/d,-m[1]/d,-m[2]/d,m[0]/d,(m[2]*m[5]-m[3]*m[4])/d,(m[1]*m[4]-m[0]*m[5])/d]};
  const loc=(h,x,y)=>{x*=gx.dpr;y*=gx.dpr;const i=h.i;return[i[0]*x+i[2]*y+i[4],i[1]*x+i[3]*y+i[5]]};
  const inside=(h,x,y,p=0)=>{const c=h.clip,X=x*gx.dpr,Y=y*gx.dpr;if(c&&(X<c[0]||X>c[2]||Y<c[1]||Y>c[3]))return false;const q=loc(h,x,y);return q[0]>=h.x-p&&q[0]<=h.x+h.w+p&&q[1]>=h.y-p&&q[1]<=h.y+h.h+p};
  const U={
    P:()=>P,find:id=>hits.find(h=>h.id===id),ids:()=>hits.filter(h=>h.fn||h.drag).map(h=>h.id),
    // 테스트용: id 자리의 화면 가운데(css px)
    center(id){const h=hits.find(h=>h.id===id);if(!h)return null;const m=h.m,x=h.x+h.w/2,y=h.y+h.h/2;return[(m[0]*x+m[2]*y+m[4])/gx.dpr,(m[1]*x+m[3]*y+m[5])/gx.dpr]},
    inval(ms=0){need=true;if(ms)hot=Math.max(hot,performance.now()+ms)},
    get need(){return need||performance.now()<hot},
    begin(){hits=[];scrs=[];frame++;need=false;U.swipe=null;U.keys=null},
    end(){for(const[k,v]of an)if(v.f!==frame)an.delete(k);for(const[k,v]of born)if(v.f!==frame)born.delete(k);
      if(P&&P.mode==='drag'&&P.hit.drag.draw)P.hit.drag.draw(P);if(fld&&fld.f!==frame)U.blur()},
    // 부드럽게 따라가는 값
    a(id,to,sp=14,from){let v=an.get(id);if(!v){v={x:from!=null?from:to,f:frame};an.set(id,v)}v.f=frame;const d=to-v.x;if(reduced())v.x=to;else if(Math.abs(d)>.0015*(1+Math.abs(to))){v.x+=d*(1-Math.exp(-gx.dt*sp));need=true}else v.x=to;return v.x},
    // 튕기는 값
    spr(id,to,k=320,c=20,from){let v=an.get(id);if(!v){v={x:from!=null?from:to,v:0,f:frame};an.set(id,v)}v.f=frame;if(reduced()){v.x=to;return to}let dt=Math.min(.032,gx.dt);for(let i=0;i<2;i++){const h=dt/2;v.v+=(-(v.x-to)*k-v.v*c)*h;v.x+=v.v*h}if(Math.abs(v.x-to)>.002||Math.abs(v.v)>.01)need=true;else{v.x=to;v.v=0}return v.x},
    // 이 id가 처음 나온 뒤 지난 시간(초)
    age(id,run=1){let b=born.get(id);if(!b){b={t:gx.t};born.set(id,b)}b.f=frame;const s=gx.t-b.t;if(s<run)need=true;return reduced()?99:s},
    hit(id,x,y,w,h,o={}){const m=gx.M;hits.push({id,x,y,w,h,m,i:inv(m),clip:gx.clipR,...o})},
    isDown:id=>!!(P&&P.hit&&P.hit.id===id&&!P.mode&&P.in),
    over:(x,y,f)=>{for(let i=hits.length-1;i>=0;i--)if(f(hits[i])&&inside(hits[i],x,y))return hits[i];return null},
    // ── 스크롤 영역: draw(폭)이 내용 높이를 돌려줌
    scroll(id,x,y,w,h,draw,o={}){let s=scr.get(id);if(!s){s={y:0,v:0,max:0};scr.set(id,s)}
      if(o.top)s.y=0;s.f=frame;if(!(P&&P.scr===s&&P.mode==='scroll')){if(Math.abs(s.v)>4){s.y+=s.v*gx.dt;s.v*=Math.exp(-gx.dt*3.4);need=true}else s.v=0;
        const t=Math.max(0,Math.min(s.max,s.y));if(t!==s.y){s.v*=.7;s.y+=(t-s.y)*(1-Math.exp(-gx.dt*14));if(Math.abs(t-s.y)<.4)s.y=t;need=true}}
      gx.save();gx.clip(x,y,w,h);U.hit(id+'#s',x,y,w,h);scrs.push({s,x,y,w,h,n:hits.length,m:gx.M,i:inv(gx.M),clip:gx.clipR});gx.move(x,y-s.y);const ch=draw(w,s);gx.restore();s.h=h;s.max=Math.max(0,(ch||0)-h);
      if(s.max>2){const on=Math.abs(s.v)>4||P&&P.scr===s&&P.mode==='scroll',a=U.a(id+'#bar',on?1:.35,8),bh=Math.max(28,h*h/(h+s.max)),by=y+(h-bh)*Math.max(0,Math.min(1,s.y/s.max));gx.rect(x+w-3.5,by+2,2.5,bh-4,{r:1.5,c:o.bar||'#5d6b83',a:a*.5})}return s},
    scrollTo(id,y){const s=scr.get(id);if(s){s.y=y;s.v=0}},scrollY:id=>(scr.get(id)||{y:0}).y,
    // ── 입력칸(글자 입력만 보이지 않는 input을 빌려 씀)
    field(id,x,y,w,h,o){const on=fld&&fld.id===id;U.box(x,y,w,h,{r:12,c:'#ffffff',b:on?PAL.blue:'#9fb0c9',bw:on?2.5:1.5});const v=o.get(),t=v||o.ph,sz=o.s||18,tw=gx.text(t,x+w/2,y+h/2,{s:sz,f:'h',w:700,al:.5,c:v?PAL.ink:'#a9b4c6',max:w-20});
      if(on){fld.f=frame;fld.o=o;if(Math.floor(gx.t*2)%2===0)gx.rect(x+w/2+(v?tw/2+2:0),y+h*.24,2,h*.52,{c:PAL.blue});need=true}U.hit(id,x,y,w,h,{fn(){fld={id,o,f:frame};tin.value=o.get();tin.maxLength=o.max||20;const c=U.center(id);if(c){tin.style.top=Math.round(c[1]-10)+'px'}tin.focus();U.inval()}})},
    blur(){if(fld){fld=null;tin.blur()}},
    // ── 그리기 묶음
    box(x,y,w,h,o){gx.rect(x,y,w,h,o)},
    // 판: 남색 테두리 + 두툼한 아래 단. st: paper(밝은 종이)·navy(남색)·glass(반투명 남색)
    panel(x,y,w,h,st='paper',o={}){const r=o.r||16;if(!o.flat)gx.rect(x-2,y+3,w+4,h+4,{r:r+2,c:'#050b18',soft:o.soft||12,a:.42});
      if(st==='glass'){gx.rect(x,y,w,h,{r,c:'#1a2c4fe6',c2:'#0e1a33e6',b:'#ffffff38',bw:1.2});return}
      const d=o.d==null?4:o.d;gx.rect(x-2,y-2,w+4,h+d+4,{r:r+2,c:PAL.navy});
      if(st==='navy'){gx.rect(x,y+d,w,h,{r,c:'#0a1428'});gx.rect(x,y,w,h,{r,c:'#2b4474',c2:'#17274a'});gx.rect(x+1.5,y+1.5,w-3,h-3,{r:r-1.5,c:'#ffffff00',b:'#ffffff26',bw:1.2})}
      else{gx.rect(x,y+d,w,h,{r,c:o.edge||'#aebfd8'});gx.rect(x,y,w,h,{r,c:o.c||'#ffffff',c2:o.c2||'#e6edf8'})}},
    BS:{blue:['#3d97ff','#0b56c2','#06357c','#ffffff'],red:['#ff5b6e','#d8001f','#86000f','#ffffff'],gold:['#ffe169','#f7a90a','#a35f00','#4a2a00'],green:['#46d98f','#0c9a58','#06603a','#ffffff'],white:['#ffffff','#dde7f5','#93a6c4','#17305c'],dark:['#46608f','#22355c','#0d1830','#ffffff']},
    // 버튼. o: st 색, s 글자 크기, sub 작은 글, on 눌린 표시, off 못 누름, fn, r, icon(그리기 함수), d 두께
    btn(id,x,y,w,h,label,o={}){const c=U.BS[o.st||'white'],dn=U.isDown(id)&&!o.off,d=o.d==null?5:o.d,p=U.a(id+'~p',dn?d-1:0,40),r=o.r==null?Math.min(14,h/2):o.r;
      gx.save();if(o.off)gx.fade(.5);gx.rect(x-2,y-2,w+4,h+d+4,{r:r+2,c:PAL.navy});gx.rect(x,y+d,w,h,{r,c:c[2]});gx.rect(x,y+p,w,h,{r,c:c[0],c2:c[1]});gx.rect(x+2.5,y+2+p,w-5,h*.44,{r:Math.max(2,r-2.5),c:'#ffffff70',c2:'#ffffff12'});
      if(o.on)gx.rect(x-2,y-2+p,w+4,h+4,{r:r+2,c:'#ffffff00',b:PAL.gold,bw:3});
      const cx=x+w/2+(o.icon&&label?h*.24:0),cy=y+h/2+p+.5,lt=c[3]==='#ffffff',ts={s:o.s||16,f:o.f||'h',w:700,c:c[3],al:.5,max:w-14-(o.icon&&label?h*.55:0),st:lt?c[2]:null,sw:lt?2.2:0,k:o.k};
      if(o.icon)o.icon(label?cx-Math.min(gx.tw(label,ts),ts.max)/2-h*.3:cx,cy,h*.42,c[3]);
      if(o.sub){gx.text(label,cx,cy-h*.13,ts);gx.text(o.sub,cx,cy+h*.23,{...ts,s:(o.s||16)*.66,w:500,sw:lt?1.6:0})}else if(label)gx.text(label,cx,cy,ts);
      gx.restore();U.hit(id,x-3,y-3,w+6,h+d+6,{fn:o.off?()=>{}:o.fn,mute:o.off||o.mute,drag:o.drag})},
    // 나란한 선택 버튼
    seg(id,x,y,w,h,items,cur,fn){gx.rect(x-2,y-2,w+4,h+4,{r:h/2+2,c:PAL.navy});gx.rect(x,y,w,h,{r:h/2,c:'#22355c',c2:'#30497c'});const n=items.length,cw=w/n,i=Math.max(0,items.findIndex(q=>q[0]===cur)),px=U.a(id+'~x',x+i*cw,18);
      gx.rect(px+2.5,y+2.5,cw-5,h-5,{r:h/2-2,c:'#ffe169',c2:'#f7a90a'});gx.rect(px+5,y+4,cw-10,(h-5)*.42,{r:h/4,c:'#ffffff80',c2:'#ffffff18'});
      items.forEach(([v,t],j)=>{gx.text(t,x+j*cw+cw/2,y+h/2+.5,{s:Math.min(15,h*.42),f:'h',w:700,al:.5,c:v===cur?'#4a2a00':'#cfe0fb',max:cw-10});U.hit(id+':'+v,x+j*cw,y-3,cw,h+6,{fn:()=>v!==cur&&fn(v)})})},
    // 켜고 끄기
    toggle(id,x,y,on,fn){const v=U.a(id+'~v',on?1:0,16),w=54,h=28;gx.rect(x-2,y-2,w+4,h+4,{r:16,c:PAL.navy});gx.rect(x,y,w,h,{r:14,c:'#8494ad',c2:'#a9b7cc'});gx.rect(x,y,w,h,{r:14,c:'#12a05f',c2:'#35cf87',a:v});gx.rect(x+2+v*(w-h),y+2,h-4,h-4,{r:12,c:'#ffffff',c2:'#dde6f3',b:PAL.navy,bw:1.4});U.hit(id,x-6,y-8,w+12,h+16,{fn})},
    // 비스듬한 제목 띠
    ribbon(t,x,y,h=30,o={}){const s=h*.62,ts={s,f:'d',w:700,c:'#ffffff',k:.16,st:o.dk||'#06357c',sw:2.4},w=(o.w||gx.tw(t,ts)+34),X=x-(o.al||0)*w;gx.save();gx.move(X,y);gx.skew(.16);gx.rect(-2,-2,w+4,h+6,{r:6,c:PAL.navy});gx.rect(0,0,w,h+2,{r:4,c:o.dk||'#06357c'});gx.rect(0,0,w,h-1,{r:4,c:o.c||'#3d97ff',c2:o.c2||'#0b56c2'});gx.rect(2,1.5,w-4,h*.4,{r:3,c:'#ffffff55',c2:'#ffffff10'});gx.restore();gx.text(t,X+w/2,y+h/2,{...ts,al:.5});return w},
    chip(t,x,y,o={}){const s=o.s||12,ts={s,f:'h',w:700,c:o.tc||'#fff'},w=gx.tw(t,ts)+s*1.1,h=s*1.7,X=x-(o.al||0)*w;gx.rect(X,y-h/2,w,h,{r:o.r==null?h/2:o.r,c:o.c||PAL.blue,c2:o.c2,b:o.b,bw:o.b?1.3:0});gx.text(t,X+w/2,y+.3,{...ts,al:.5});return w},
    // ── 서식 글: <b> <b class="red|gold|blue|grn|kw"> <small> <span class="muted"> <br>. 띄어쓰기에서 줄바꿈(긴 낱말은 글자에서)
    rich(mk,x,y,w,o={}){const L=layout(mk,w,o),s=o.s||14;let Y=y;for(const l of L.lines){if(gx.seen(x,Y,w,l.h)){const ox=x+(o.al||0)*(w-l.w);for(const r of l.runs){gx.text(r.t,ox+r.x,Y+l.h/2,r.st);if(r.u)gx.rect(ox+r.x,Y+l.h/2+r.st.s*.58,r.w,1.3,{c:r.st.c,a:.55})}}Y+=l.h}return Y-y},
    richH:(mk,w,o={})=>layout(mk,w,o).h,
    // 위에서 아래로 쌓기
    flow(x,y,w,o={}){const dk=o.dark,f={x,y,w,gap(n){f.y+=n;return f},
      h(t){f.y+=6;gx.rect(x,f.y+3,4,15,{r:2,c:PAL.red});gx.text(t,x+11,f.y+11,{s:16.5,f:'h',w:700,c:dk?'#fff':PAL.ink});f.y+=26;return f},
      p(mk,q={}){f.y+=U.rich(mk,x+(q.in||0),f.y,w-(q.in||0),{s:13.5,dark:dk,...q})+(q.g==null?6:q.g);return f},
      muted(mk){return f.p(mk,{s:12.5,c:dk?'#a9bbd8':PAL.mut})},
      li(mk){gx.rect(x+4,f.y+7,4.5,4.5,{r:2.5,c:dk?PAL.gold:PAL.blue});return f.p(mk,{in:15,s:13.2,g:7})},
      div(t){f.y+=12;const tw=gx.tw(t,{s:13,f:'h',w:700})/2+10;gx.rect(x,f.y+7,w/2-tw,2,{r:1,c:dk?'#ffffff33':'#b9c6da'});gx.rect(x+w/2+tw,f.y+7,w/2-tw,2,{r:1,c:dk?'#ffffff33':'#b9c6da'});gx.text(t,x+w/2,f.y+8,{s:13,f:'h',w:700,al:.5,c:dk?'#cfe0fb':PAL.mut});f.y+=26;return f},
      // cols: [[제목, 너비 비율, 정렬]], rows: 칸마다 서식 글 또는 [높이, (x,y,w)=>그리기]
      table(cols,rows,q={}){const tot=cols.reduce((a,c)=>a+c[1],0),cw=cols.map(c=>c[1]/tot*w),s=q.s||12.5,head=cols.some(c=>c[0]);
        if(head){gx.rect(x,f.y,w,24,{r:6,c:dk?'#ffffff1c':'#dbe5f3'});let X=x;cols.forEach((c,i)=>{gx.text(c[0],X+(c[2]?cw[i]-6:6),f.y+12.5,{s:s-.5,f:'h',w:700,al:c[2]?1:0,c:dk?'#cfe0fb':'#47597a',max:cw[i]-8});X+=cw[i]});f.y+=26}
        rows.forEach((r,ri)=>{const H=Math.max(...r.map((c,i)=>Array.isArray(c)?c[0]:U.richH(String(c),cw[i]-9,{s})),16)+8;if(ri)gx.rect(x,f.y-1,w,1,{c:dk?'#ffffff1f':'#d3dcea'});let X=x;const fd=r.gone;if(fd){gx.save();gx.fade(.4)}
          r.forEach((c,i)=>{if(Array.isArray(c)){if(gx.seen(X,f.y,cw[i],H))c[1](X+6,f.y+(H-c[0])/2,cw[i]-9)}else{const h=U.richH(String(c),cw[i]-9,{s});U.rich(String(c),X+(cols[i][2]?3:6),f.y+(H-h)/2,cw[i]-9,{s,dark:dk,al:cols[i][2]?1:0})}X+=cw[i]});if(fd)gx.restore();f.y+=H});f.y+=6;return f}};return f},
    toastMsg:null,toast(t){U.toastMsg={t,at:performance.now()};U.inval(2600)},
    drawToast(cx,y){const q=U.toastMsg;if(!q)return;const e=(performance.now()-q.at)/1000;if(e>2.4){U.toastMsg=null;return}const k=Math.min(1,e*7)*Math.min(1,(2.4-e)*5),w=Math.min(340,gx.tw(q.t,{s:14,f:'h',w:700})+36),h=U.richH(q.t,w-30,{s:14})+18;gx.at(cx,y+(1-k)*14,{a:k},()=>{U.panel(-w/2,-h/2,w,h,'navy',{r:14,d:3});U.rich(q.t,-w/2+15,-h/2+9,w-30,{s:14,dark:1,al:.5,w:700})})}
  };
  // 서식 글 나누기
  const CLS_C={red:['#d6001f','#ff8d86'],gold:['#b36b00','#ffd84a'],blue:['#0b56b8','#7fbcff'],grn:['#0c8a50','#6fe3a6'],muted:['#5d6b83','#a9bbd8'],kw:['#0b56b8','#ffd84a'],more:['#5d6b83','#a9bbd8'],okline:['#0c8a50','#6fe3a6'],no:['#5d6b83','#a9bbd8'],ps:['#0b56b8','#7fbcff'],cls:null};
  const LC=new Map();
  function layout(mk,w,o){const k=mk+'|'+Math.round(w)+'|'+(o.s||14)+(o.dark?1:0)+(o.c||'')+(o.w||'')+(o.lh||'')+(o.f||'');let L=LC.get(k);if(L)return L;
    const s=o.s||14,lh=o.lh||1.42,di=o.dark?1:0,base={s,f:o.f||'b',w:o.w||500,c:o.c||(o.dark?'#eaf1fd':PAL.ink)},sk=[base],toks=[];let u=[0];
    for(const m of mk.matchAll(/<(\/?)([a-z0-9]+)([^>]*)>|([^<]+)/g)){
      if(m[4]!=null){const st=sk[sk.length-1],t=m[4].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/\s+/g,' ');for(const q of t.match(/[^ ]+ ?| /g)||[])toks.push([q,st,u[u.length-1]])}
      else if(m[2]==='br')toks.push(['\n',base]);
      else if(m[1]){if(sk.length>1){sk.pop();u.pop()}}
      else{const c=/class="([^"]*)"/.exec(m[3]),cl=c?c[1].split(' ')[0]:'',t=sk[sk.length-1],q={...t};if(m[2]==='b'||m[2]==='em'||m[2]==='strong')q.w=700;if(m[2]==='small')q.s=s*.87;if(CLS_C[cl])q.c=CLS_C[cl][di];sk.push(q);u.push(cl==='kw'?1:0)}}
    const lines=[];let cur=[],x=0;const close=()=>{while(cur.length&&/^ *$/.test(cur[cur.length-1].t))cur.pop();if(cur.length){const l=cur[cur.length-1];l.t=l.t.replace(/ +$/,'');l.w=gx.tw(l.t,l.st)}const l=cur[cur.length-1];lines.push({runs:cur,w:l?l.x+l.w:0,h:s*lh});cur=[];x=0};
    const add=(t,st,un)=>{const l=cur[cur.length-1];if(l&&l.st===st&&l.u===un&&!un){l.t+=t;l.w=gx.tw(l.t,st);x=l.x+l.w}else{const tw=gx.tw(t,st);cur.push({t,st,x,w:tw,u:un});x+=tw}};
    for(const[t,st,un]of toks){if(t==='\n'){close();continue}const tw=gx.tw(t.replace(/ +$/,''),st);if(x+tw<=w+.5){if(!cur.length&&t===' ')continue;add(t,st,un);continue}
      if(tw>w*.7&&t.length>6){let part='';for(const ch of t){if(x+gx.tw(part+ch,st)>w){if(part)add(part,st,un);close();part=''}part+=ch}if(part)add(part,st,un)}else{if(cur.length)close();if(t!==' ')add(t,st,un)}}
    if(cur.length)close();L={lines,h:lines.length*s*lh};if(LC.size>1500)LC.clear();LC.set(k,L);return L}
  U.relayout=()=>LC.clear();
  // ── 입력
  // 그 자리의 스크롤 영역(그 위를 창이 덮고 있으면 아님)
  const scrAt=(x,y)=>{for(let i=scrs.length-1;i>=0;i--){const q=scrs[i];if(inside(q,x,y)&&!hits.slice(q.n).some(h=>h.block&&inside(h,x,y)))return q}return null};
  let fld=null;const tin=document.createElement('input');tin.id='tin';tin.autocomplete='off';tin.spellcheck=false;tin.setAttribute('autocapitalize','off');
  tin.addEventListener('input',()=>{if(fld){fld.o.set(tin.value);if(fld.o.sync&&tin.value!==fld.o.get())tin.value=fld.o.get();U.inval()}});tin.addEventListener('blur',()=>{if(fld){const o=fld.o;fld=null;o.done&&o.done();U.inval()}});tin.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){const o=fld&&fld.o;tin.blur();o&&o.enter&&o.enter()}});
  U.bind=cv=>{document.body.append(tin);const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    cv.addEventListener('pointerdown',e=>{if(P||e.button>0)return;e.preventDefault();const[x,y]=pos(e);if(fld)tin.blur();P={id:e.pointerId,x,y,x0:x,y0:y,t:performance.now(),mode:null,in:true,vx:0,vy:0,lt:performance.now()};try{cv.setPointerCapture(e.pointerId)}catch(_){}
      for(let i=hits.length-1;i>=0;i--)if(inside(hits[i],x,y)){P.hit=hits[i];break}
      const sc=scrAt(x,y);if(sc){P.scr=sc.s;P.sv=Math.abs(sc.s.v)>60;sc.s.v=0;P.sy=sc.s.y}
      if(P.hit&&P.hit.down)P.hit.down(P);U.inval()});
    cv.addEventListener('pointermove',e=>{const[x,y]=pos(e);if(!P||e.pointerId!==P.id)return;const now=performance.now(),dt=Math.max(1,now-P.lt)/1000,k=1/gx.S;P.vx=P.vx*.6+(x-P.x)*k/dt*.4;P.vy=P.vy*.6+(y-P.y)*k/dt*.4;P.x=x;P.y=y;P.lt=now;const dx=x-P.x0,dy=y-P.y0;P.dx=dx*k;P.dy=dy*k;
      if(!P.mode&&Math.hypot(dx,dy)>8){const h=P.hit;if(h&&h.drag&&(!h.drag.axis||(h.drag.axis==='x')===(Math.abs(dx)>Math.abs(dy))||!P.scr)){P.mode='drag';h.drag.start&&h.drag.start(P)}else if(P.scr&&Math.abs(dy)>=Math.abs(dx))P.mode='scroll';else if(U.swipe&&Math.abs(dx)>Math.abs(dy)&&!(h&&h.noswipe))P.mode='swipe';else if(P.scr)P.mode='scroll';else P.mode='none'}
      if(P.mode==='drag')P.hit.drag.move&&P.hit.drag.move(P);else if(P.mode==='scroll'){let t=P.sy-dy*k;const m=P.scr.max;if(t<0)t*=.4;else if(t>m)t=m+(t-m)*.4;P.scr.y=t}else if(P.mode==='swipe')U.swipe&&U.swipe.move(P.dx);
      P.in=!!(P.hit&&inside(P.hit,x,y,12));U.inval()});
    const up=e=>{if(!P||e.pointerId!==P.id)return;const p=P,ok=e.type==='pointerup';if(performance.now()-p.lt>90)p.vx=p.vy=0;if(p.mode==='drag'){p.hit.drag.end&&p.hit.drag.end(p,ok);P=null}
      else{P=null;if(p.mode==='scroll')p.scr.v=-p.vy;else if(p.mode==='swipe')U.swipe&&U.swipe.end(p.dx||0,p.vx);else if(!p.mode&&ok&&!p.sv&&p.hit&&p.hit.fn&&inside(p.hit,p.x,p.y,12)){if(!p.hit.mute)SFX.click();p.hit.fn(p)}}U.inval()};
    cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
    cv.addEventListener('wheel',e=>{const[x,y]=pos(e),q=scrAt(x,y);if(q){const s=q.s;s.y=Math.max(0,Math.min(s.max,s.y+e.deltaY/gx.S));s.v=0;e.preventDefault();U.inval()}},{passive:false});
    cv.addEventListener('contextmenu',e=>e.preventDefault())};
  return U})();
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>1-Math.pow(1-clamp(t),3),easeIO=t=>{t=clamp(t);return t*t*(3-2*t)},backOut=t=>{t=clamp(t)-1;return 1+t*t*(2.7*t+1.7)};
