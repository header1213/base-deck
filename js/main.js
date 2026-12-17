// 렌더 진입점·전역 이벤트·제스처·초기화
// iOS Safari 등 touch-action을 무시하는 경우 대비: 경기 중 스크롤 영역 밖 터치 이동은 막음
document.addEventListener('touchmove',e=>{if(G?!e.target.closest('.sheetbody,.sheethd,.side'):!e.target.closest('.tabbody:not(.t-play),.hbox'))e.preventDefault()},{passive:false});
// 홈 화면 끌어다 놓기(타순·수비 위치): 같은 data-drag 묶음끼리 놓은 자리와 맞바꿈. 짧게 누르면 평소 버튼 동작
{let dg=null;const clr=()=>document.querySelectorAll('.dgover').forEach(x=>x.classList.remove('dgover'));
  const over=(e,g)=>{const t=document.elementFromPoint(e.clientX,e.clientY);return t&&t.closest(`[data-drag="${g}"]`)};
  document.addEventListener('pointerdown',e=>{if(G||dg||e.button>0)return;const el=e.target.closest('[data-drag]');if(!el)return;dg={el,g:el.dataset.drag,x:e.clientX,y:e.clientY,id:e.pointerId,on:false}});
  document.addEventListener('pointermove',e=>{if(!dg||e.pointerId!==dg.id)return;
    if(!dg.on){if(Math.hypot(e.clientX-dg.x,e.clientY-dg.y)<8)return;dg.on=true;const r=dg.el.getBoundingClientRect(),gh=dg.el.cloneNode(true);
      gh.classList.add('dghost');gh.removeAttribute('data-drag');gh.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;pointer-events:none;z-index:99`;
      document.body.append(gh);dg.gh=gh;dg.ox=dg.x-r.left;dg.oy=dg.y-r.top;dg.el.classList.add('dgsrc')}
    e.preventDefault();dg.gh.style.left=e.clientX-dg.ox+'px';dg.gh.style.top=e.clientY-dg.oy+'px';
    const tg=over(e,dg.g);clr();if(tg&&tg!==dg.el)tg.classList.add('dgover')});
  const up=e=>{if(!dg||e.pointerId!==dg.id)return;const d=dg;dg=null;if(!d.on)return;d.gh.remove();d.el.classList.remove('dgsrc');clr();
    // 끌고 난 직후 따라오는 click은 버튼 동작으로 치지 않음
    const kill=ev=>{ev.stopPropagation();ev.preventDefault()};document.addEventListener('click',kill,true);setTimeout(()=>document.removeEventListener('click',kill,true),60);
    const tg=e.type==='pointerup'&&over(e,d.g);if(tg&&tg!==d.el){SET.gsel=null;luSwap(d.g,d.el.dataset.dv,tg.dataset.dv)}};
  document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up)}
// 홈 화면: 옆에 붙은 탭 화면을 손가락으로 끌어오듯 전환(가로 스크롤 영역·창이 열린 동안은 제외)
{let sw=null;const trk=()=>$('setup').querySelector('.tabtrack');
  document.addEventListener('touchstart',e=>{sw=null;if(G||e.touches.length!==1||SET.modal||SET.step==='wait')return;const t=e.target;if(!t.closest('.tabview')||t.closest('.hmodal,.strip,.scroll,input,textarea,select,[data-drag]'))return;const p=e.touches[0];sw={x:p.clientX,y:p.clientY,t:performance.now(),ax:null,dx:0,w:$('setup').querySelector('.tabview').clientWidth,i:tabIx(SET.tab||'play')}},{passive:true});
  document.addEventListener('touchmove',e=>{if(!sw||G)return;const p=e.touches[0],dx=p.clientX-sw.x,dy=p.clientY-sw.y;
    if(!sw.ax){if(Math.hypot(dx,dy)<8)return;sw.ax=Math.abs(dx)>Math.abs(dy)?'x':'y'}
    if(sw.ax!=='x')return;e.preventDefault();
    const edge=(dx>0&&sw.i===0)||(dx<0&&sw.i===TABS.length-1);sw.dx=edge?dx/3:dx; // 끝 탭에서는 살짝만 끌림
    const tr=trk();if(tr){tr.classList.remove('anim');tr.style.transform=`translateX(calc(${-sw.i*100}% + ${sw.dx}px))`}},{passive:false});
  const end=e=>{if(!sw||G)return;const s=sw;sw=null;if(s.ax!=='x')return;const tr=trk();if(!tr)return;
    const v=s.dx/Math.max(1,performance.now()-s.t),go=Math.abs(s.dx)>s.w*.22||Math.abs(v)>.45,j=s.i+(s.dx<0?1:-1);
    if(go&&j>=0&&j<TABS.length){SET.slideFrom=-s.i*100+s.dx/s.w*100;setupAct('tab',TABS[j][0])}
    else{tr.classList.add('anim');tr.style.transform=`translateX(${-s.i*100}%)`}};
  document.addEventListener('touchend',end,{passive:true});document.addEventListener('touchcancel',end,{passive:true})}
function render(){
  $('setup').hidden=!!G;$('game').hidden=!G;document.documentElement.classList.toggle('ingame',!!G);if(G)scrollTo(0,0);
  if(G){$('setup').innerHTML='';renderGame()}else{cancelAnimationFrame(animT);playField.stop&&playField.stop();clearTimeout(fxT);renderSetup()}
  sndBgm(!!G&&!G.over); // 배경음은 경기 중에만
}
document.addEventListener('change',e=>{const s=e.target.closest('[data-chg]');if(!s||G)return;SET[s.dataset.chg]=s.value;render()});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b||b.disabled||b.closest('#curtain'))return;
  const a=b.dataset.act,v=b.dataset.v;
  if(G||a!=='tab'&&a!=='playball')SFX.click(); // 홈 탭 전환·플레이 볼은 setupAct에서 따로
  if(!G)return setupAct(a,v,e,b);
  // 즉시 퇴장: 확인 창을 띄운 뒤 홈으로
  if(a==='btx'){UI.btx=!UI.btx;return renderBat()}
  if(a==='quit'){$('quitdlg').hidden=false;return}
  if(a==='quitno'){if(e.target.closest('.qbox')&&b.closest('.qbox')==null)return;$('quitdlg').hidden=true;return}
  if(a==='quitok')$('quitdlg').hidden=true;
  if(a==='new'||a==='quitok'){if(G.mode==='online')netLeave();UI.sheet=null;G=null;SET.step='home';SET.modal=null;SET.t=0;render();scrollTo(0,0);return}
  const redraft=()=>{const d=G.draft;if(!d.pk)return;d.e=effFor(d.pk,curStg(),d.sp);if(d.sr!=null){if(validS(d.sr,d.sc,d.e)){const a=arrOf(d.sr,d.sc,d.e);d.r=a.r;d.c=a.c}else d.r=d.c=d.sr=d.sc=null}};
  if(a==='info'){UI.sheet=v||'pit';return renderInfo()}
  if(a==='sheetx'){UI.sheet=null;return renderInfo()}
  if(a==='tab'){UI.sheet=v;return renderInfo()}
  if(a==='pk'){const d=G.draft;d.pi=+v;d.pk=G.pc[pt()].hand[+v];d.e=effFor(d.pk,curStg(),d.sp);if(d.sr==null||!validS(d.sr,d.sc,d.e)){d.sr=3;d.sc=3;if(!validS(3,3,d.e)){d.sr=3-d.e.up;d.sc=3-d.e.arm}}redraft()}
  else if(a==='mis')return act({t:'mis',v})
  else if(a==='psp'){G.draft.sp=G.draft.sp===v?null:v;redraft()}
  else if(a==='bsp')return act({t:'bsp',v})
  else if(a==='steal')return act({t:'steal',keep:PREF.stealKeep?1:0})
  else if(a==='trt')return act({t:'trt',v})
  else if(a==='zan')return act({t:'zan',v:+v})
  else if(a==='throw')return act({t:'pitch',pk:G.draft.pk,r:G.draft.r,c:G.draft.c,sp:G.draft.sp||null})
  else if(a==='visit'){const sp=G.draft.sp;act({t:'visit'});G.draft={pk:null,pi:null,r:null,c:null,sr:null,sc:null,sp}}
  else if(a==='card'){G.sel.ci=+v;const k=G.bs.hand[+v];if(G.sel.r==null||!swOk(k,G.sel.r,G.sel.c)){G.sel.r=3;G.sel.c=3}}
  else if(a==='swing')return act({t:'swing',ci:G.sel.ci,r:G.sel.r,c:G.sel.c});
  else if(a==='take')return act({t:'take',ci:G.sel.ci});
  else if(a==='next'){if(G.phase!=='result')return;next();return netPump()}
  else if(a==='replay')return playField(G.res.def);
  else return;
  render();
});
$('grid').addEventListener('click',e=>{
  const el=e.target.closest('.c[data-r]');if(!el||!G)return;
  const r=+el.dataset.r,c=+el.dataset.c;
});
// 스윙 카드 위치는 밀어서(스와이프) 옮김: 드래그한 거리만큼 칸 단위로 이동
{let drag=null;const gridEl=$('grid');
 const pitching=()=>G&&G.phase==='pitch'&&human(pt())&&G.mis&&G.mis.pick&&G.draft.pk&&G.draft.sr!=null;
 const canDrag=()=>pitching()||G&&G.phase==='bat'&&human(bt())&&G.sel.ci!=null&&G.sel.r!=null;
 const cur=()=>G.phase==='pitch'?[G.draft.sr,G.draft.sc]:[G.sel.r,G.sel.c];
 const fire=()=>{if(G.phase==='pitch'){const d=G.draft;if(d.pk&&d.r!=null)act({t:'pitch',pk:d.pk,r:d.r,c:d.c,sp:d.sp||null})}else act({t:'swing',ci:G.sel.ci,r:G.sel.r,c:G.sel.c})};
 const moveTo=(r,c)=>{r=Math.max(0,Math.min(N-1,r));c=Math.max(0,Math.min(N-1,c));
   if(G.phase==='pitch'){const d=G.draft;if(!validS(r,c,d.e)){if(validS(r,d.sc,d.e))c=d.sc;else if(validS(d.sr,c,d.e))r=d.sr;else return}
     if(r!==d.sr||c!==d.sc){const a=arrOf(r,c,d.e);d.sr=r;d.sc=c;d.r=a.r;d.c=a.c;renderGrid();renderAct()}return}
   const k=G.bs.hand[G.sel.ci];
   if(!swOk(k,r,c)){// 한 축만이라도 맞춰서 벽에 붙듯 멈추기
     if(swOk(k,r,G.sel.c))c=G.sel.c;else if(swOk(k,G.sel.r,c))r=G.sel.r;else return}
   if(r!==G.sel.r||c!==G.sel.c){G.sel.r=r;G.sel.c=c;renderGrid();renderAct()}};
 const stageEl=$('stage');
 // 가로 화면에서는 오른쪽 패널의 빈 곳(카드 사이 여백 포함)을 밀면 위치 조정, 짧게 탭하면 스윙·투구
 const down=(el,pad)=>e=>{if(!canDrag()||e.target.closest('button,.hc,.hud,.legend,.battag,.sheet'))return;if(pad&&!LAND.matches)return;
   const cell=gridEl.firstElementChild.getBoundingClientRect();const[r0,c0]=cur();drag={x:e.clientX,y:e.clientY,r:r0,c:c0,w:cell.width+2,id:e.pointerId,pad};
   drag.t0=performance.now();drag.moved=false;el.setPointerCapture(e.pointerId);gridEl.classList.add('dragging')};
 stageEl.addEventListener('pointerdown',down(stageEl,false));
 const padEl=$('panel');padEl.addEventListener('pointerdown',down(padEl,true));
 padEl.addEventListener('pointermove',e=>{if(!drag||!drag.pad||e.pointerId!==drag.id)return;e.preventDefault();if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8)drag.moved=true;moveTo(drag.r+Math.round((e.clientY-drag.y)/drag.w),drag.c+Math.round((e.clientX-drag.x)/drag.w))});
 // 오른쪽 패널도 밀지 않고 짧게 탭하면 투구·스윙
 const padUp=e=>{if(drag&&drag.pad&&e.pointerId===drag.id){const tap=!drag.moved&&performance.now()-drag.t0<500&&e.type==='pointerup';drag=null;gridEl.classList.remove('dragging');if(tap&&canDrag())fire()}};padEl.addEventListener('pointerup',padUp);padEl.addEventListener('pointercancel',padUp);
 stageEl.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;e.preventDefault();
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8)drag.moved=true;
   moveTo(drag.r+Math.round((e.clientY-drag.y)/drag.w),drag.c+Math.round((e.clientX-drag.x)/drag.w))});
 // 밀지 않고 짧게 탭하면 스윙
 const up=e=>{if(drag&&e.pointerId===drag.id){const tap=!drag.moved&&performance.now()-drag.t0<500&&e.type==='pointerup';drag=null;gridEl.classList.remove('dragging');
   if(tap&&canDrag())fire()}};
 stageEl.addEventListener('pointerup',up);stageEl.addEventListener('pointercancel',up);
 // 카드를 끌어 화면 위쪽으로 던지면 버림: 타자는 기다리기, 투수는 견제
 let cd=null,eatClick=false;const handEl=$('hand');
 handEl.addEventListener('pointerdown',e=>{const b=e.target.closest('.hc');if(!b||!G)return;const bat=G.phase==='bat'&&human(bt()),pk=G.phase==='pitch'&&human(pt())&&canPick();if(!bat&&!pk)return;
   cd={b,bat,ci:+b.dataset.v,x:e.clientX,y:e.clientY,id:e.pointerId,moved:false,thr:stageEl.getBoundingClientRect().height*.2};b.setPointerCapture(e.pointerId)});
 handEl.addEventListener('pointermove',e=>{if(!cd||e.pointerId!==cd.id)return;const dx=e.clientX-cd.x,dy=e.clientY-cd.y;
   // 카드를 집으면 연한 안내가 뜨고, 버려지는 높이에 가까울수록 진해짐. 넘으면 '카드를 버려서 기다리기(견제)'
   if(!cd.moved&&Math.hypot(dx,dy)>10){cd.moved=true;cd.b.classList.add('drag');if(!$('droptip'))(LAND.matches?$('ptop'):stageEl).insertAdjacentHTML('beforeend','<div class="droptip" id="droptip"></div>')}
   if(cd.moved){e.preventDefault();cd.b.style.translate=`${dx}px ${dy}px`;const go=dy<-cd.thr,p=Math.max(0,Math.min(1,-dy/cd.thr)),v=cd.bat?'기다리기':'견제',tip=$('droptip');handEl.classList.toggle('drop',go);
     if(tip){tip.classList.toggle('go',go);tip.style.opacity=go?1:(.3+.55*p).toFixed(2);tip.textContent=go?`카드를 버려서 ${v}`:`위로 더 던지면 카드를 버리고 ${v}`}}});
 const cup=e=>{if(!cd||e.pointerId!==cd.id)return;const c=cd;cd=null;const dy=e.clientY-c.y;const tip=$('droptip');if(tip)tip.remove();handEl.classList.remove('drop');
   if(!c.moved)return;eatClick=true;setTimeout(()=>eatClick=false,0);
   if(e.type==='pointerup'&&dy<-c.thr&&G&&c.bat&&G.phase==='bat')act({t:'take',ci:c.ci});else if(e.type==='pointerup'&&dy<-c.thr&&!c.bat&&canPick())act({t:'pick',i:c.ci});else{c.b.classList.remove('drag');c.b.style.translate=''}};
 handEl.addEventListener('pointerup',cup);handEl.addEventListener('pointercancel',cup);
 document.addEventListener('click',e=>{if(eatClick){e.stopPropagation();e.preventDefault();eatClick=false}},true);
 document.addEventListener('keydown',e=>{if(e.key==='Enter'&&canDrag()){e.preventDefault();return fire()}
   if(G&&G.phase==='pitch'&&human(pt())&&(e.key==='Backspace'||e.key==='Delete')&&G.draft.pi!=null&&canPick()){e.preventDefault();return act({t:'pick',i:G.draft.pi})}
   if(!G||G.phase!=='bat'||!human(bt()))return;
   if((e.key==='Backspace'||e.key==='Delete')&&G.sel.ci!=null){e.preventDefault();return act({t:'take',ci:G.sel.ci})}});
 $('sheet').addEventListener('click',e=>{if(e.target.id==='sheet'){UI.sheet=null;renderInfo()}});
 document.addEventListener('keydown',e=>{if(!canDrag())return;const d={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key];if(!d)return;e.preventDefault();const[r0,c0]=cur();moveTo(r0+d[0],c0+d[1])});
}
// 무대 크기 비율(--k)
{const st=$('stage'),fit=()=>{const w=st.clientWidth;if(w)st.style.setProperty('--k',Math.max(.5,Math.min(1.35,w/(LAND.matches?345:390))).toFixed(3))};new ResizeObserver(fit).observe(st);fit()}
// 손패 카드에 포커스가 가면 브라우저가 무대를 스크롤해 화면이 밀리는 것을 막음
$('stage').addEventListener('scroll',e=>{e.currentTarget.scrollTop=0;e.currentTarget.scrollLeft=0});
const help=$('helpBtn'),leg=$('legend');
help.addEventListener('click',()=>{leg.hidden=!leg.hidden;help.setAttribute('aria-expanded',String(!leg.hidden))});
$('pTab').innerHTML=`<table><thead><tr><th>구종</th><th>구속</th><th>보이는 위치 → 실제 도착</th></tr></thead><tbody>${Object.values(PITCHES).map(P=>`<tr><td>${P.n}</td><td>${SPD[P.t]}</td><td>${mv(P)}</td></tr>`).join('')}</tbody></table>`;
$('cTab').innerHTML=`<table><thead><tr><th>카드</th><th>모양</th><th class="n">비용</th></tr></thead><tbody>${Object.keys(CARDS).map(k=>`<tr><td>${CARDS[k].n}</td><td>${mini(k,10)}</td><td class="n">${CARDS[k].c}</td></tr>`).join('')}</tbody></table>`;
$('rTab').innerHTML=`<table><thead><tr><th>타구 질</th><th>뜬공</th><th>라인드라이브</th><th>땅볼</th></tr></thead><tbody>${[[4,'완벽한 타구'],[3,'좋은 타구'],[2,'약한 타구']].map(([q,n])=>`<tr><td>${n}</td><td>${cellTxt(TABLE[q].F)}</td><td>${cellTxt(TABLE[q].N)}</td><td>${cellTxt(TABLE[q].G)}</td></tr>`).join('')}<tr><td>빗맞은 타구</td><td>내야를 살짝 넘는 짧은 뜬공</td><td>내야를 살짝 넘는 짧은 뜬공</td><td>느리게 튀는 땅볼</td></tr></tbody></table>`;
// 가로로 눕힌 휴대폰: 미션·타자 설명·손패를 무대 오른쪽 패널로 옮기고, 정보 창은 늘 열어 둠
function placeLand(){const L=LAND.matches,pt=$('ptop');
  if(L)pt.append($('mistag'),$('battag'),$('hand'));
  else{document.querySelector('.topinfo').append($('mistag'),$('battag'));$('grid').after($('hand'));if(UI.land)UI.sheet=null}
  UI.land=L;if(G)renderGame()}
LAND.addEventListener('change',placeLand);if(LAND.matches)placeLand();
render();

