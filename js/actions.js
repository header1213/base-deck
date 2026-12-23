// 행동(act/applyAct): 화면 조작과 온라인 상대 행동을 같은 경로로 처리
// ── 행동: 화면 조작과 상대 기기에서 온 행동이 모두 여기로 들어와 같은 순서로 적용됨
let applying=0;
function applyAct(a){
  applying++;try{applyAct0(a)}finally{applying--}
}
function applyAct0(a){
  if(G.phase==='result'&&!G.over&&(a.t==='mis'||a.t==='pitch'||a.t==='visit'||a.t==='pick'))next();
  if(G.over)return;
  if(a.t==='mis'){if(G.mis&&!G.mis.pick&&G.mis.offer.includes(a.v)){G.mis.pick=a.v;render()}}
  else if(a.t==='visit'){if(canVisit()){doVisit(pt());render()}}
  else if(a.t==='pick'){if(canPick()){doPick(pt(),a.i);if(G.phase==='pitch'){G.draft={pk:null,pi:null,r:null,c:null,sr:null,sc:null,sp:G.draft.sp}}render()}}
  else if(a.t==='pitch'){commitPitch(a.pk,a.r,a.c,a.sp||undefined);toBat()}
  else if(a.t==='bsp'){if(bspOpts().includes(a.v)){useBsp(a.v);G.pend.bspShown=true;render();cutin(bt(),PLAYERS[a.v].sp,PLAYERS[a.v].sd)}}
  else if(a.t==='steal'){if(canSteal()){const s=stlOf(bt());s.on=s.on?0:1;s.keep=a.keep?1:0;render()}}
  else if(a.t==='trt'){if(trTogOpts().includes(a.v)){flipSide(a.v);render()}}
  else if(a.t==='swing'){if(G.phase!=='bat')return;
    // 트윈이 기세가 있으면 바로 판정하지 않고, 실제 공을 보여 주며 잔상을 쓸지 고르게 함
    if(zanOk()){G.zan={ci:a.ci,r:a.r,c:a.c};G.phase='zan';render()}else resolve({type:'swing',ci:a.ci,r:a.r,c:a.c})}
  else if(a.t==='zan'){if(G.phase!=='zan')return;const z=G.zan;G.phase='bat';if(a.v)useZan();resolve({type:'swing',ci:z.ci,r:z.r,c:a.v?N-1-z.c:z.c,zan:a.v?1:0})}
  else if(a.t==='take'){if(G.phase==='bat')resolve({type:'take',ci:a.ci})}
  if(G&&G.phase==='result')G.holdUntil=Date.now()+(G.res&&(G.res.def||G.res.pick)?6500:2600);
}
// 견제 가능: 투구 단계·견제할 주자 있음(고스트는 견제 불가)·손패 2장 이상·이번 공에 아직 견제 안 함(주자에 플래시가 있으면 여러 번)
const canPick=()=>!!G&&G.phase==='pitch'&&pickB()>0&&G.pc[pt()].hand.length>=2&&(!G.nolead||flashOn());
// 내 행동: 실시간 대전이면 번호를 붙여 상대에게 보내고, 바로 적용
function act(a){
  if(G.mode==='online'){a.n=G.nAct;NET.mine.push(a);if(NET.mine.length>24)NET.mine.shift();netSend()}
  G.nAct++;applyAct(a);
}
// 상대 행동: 다음 번호의 행동이 와 있으면 적용. 결과 화면을 보는 중이면 잠깐 기다렸다가
let pumpT=null;
function netPump(){
  clearTimeout(pumpT);
  if(!G||G.mode!=='online'||G.over||!NET.peer)return;
  if(applying){pumpT=setTimeout(netPump,30);return}
  const L=NET.peer.presence&&Array.isArray(NET.peer.presence.acts)?NET.peer.presence.acts:[];
  const a=L.find(x=>x&&x.n===G.nAct);if(!a)return;
  if(G.phase==='result'&&G.holdUntil&&Date.now()<G.holdUntil){pumpT=setTimeout(netPump,G.holdUntil-Date.now()+50);return}
  const mine=a.t==='mis'||a.t==='pitch'||a.t==='visit'?pt():bt();
  if(mine===NET.me){console.warn('순서가 맞지 않는 행동',a);return}
  G.nAct++;applyAct(a);pumpT=setTimeout(netPump,30);
}
function netSend(){if(NET.room)NET.room.presence({app:'sbb',v:1,team:NET.me,ready:NET.ready,build:NET.ready?NET.build:null,inn:NET.inn,seed:NET.seed,acts:NET.mine}).catch(()=>{})}
function curtain(t,s){const el=$('curtain');el.innerHTML=`<h2>${t}</h2><p>${s}</p><button class="pri" id="cgo">준비됐어요</button>`;el.classList.add('on');const btn=$('cgo');btn.focus();btn.onclick=()=>el.classList.remove('on')}

