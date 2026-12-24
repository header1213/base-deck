// 경기 화면 UI: 그리드·손패·HUD·조작줄·정보 시트·연출
// ── 그리드 (투구판)
function renderGrid(){
  const ph=G.phase;let tgt=null,sh=null,arr=null,card=null,pv=null;const gh={};
  if(ph==='pitch'||ph==='bat')pv=G.prev&&G.prev.s;
  if(ph==='pitch'&&G.draft.pk&&G.draft.r!=null){tgt=G.draft;sh=shownOf(G.draft)}
  if(ph==='bat'){
    sh=shownOf(G.pend);if(G.mode==='online'&&human(pt()))tgt=G.pend; // 내가 던진 공은 내 화면에만 도착 칸 표시
    // 구종마다 그 공이라면 받을 구속 변화 보정(tunnel()과 같은 규칙): [강화] 초록, [약화] 빨강
    for(const o of ghostsOf(G.pend))if(inG(o.r,o.c)){const m=tunnel(G.pend,o.k,1).m,lab=o.z0?'도착':PITCHES[o.k].ab;
      (gh[o.r+','+o.c]=gh[o.r+','+o.c]||[]).push(m>0?`<i class="up">${lab}</i>`:m<0?`<i class="dn">${lab}</i>`:lab)}
    if(G.sel.ci!=null&&G.sel.r!=null)card={k:G.bs.hand[G.sel.ci],r:G.sel.r,c:G.sel.c,pin:!!G.bsa.needle};
  }
  if(ph==='result'){sh=shownOf(G.pend);arr=G.pend;if(G.res.a.type==='swing')card={k:G.res.ck,r:G.res.a.r,c:G.res.a.c,pin:G.res.pin}}
  // 잔상 고르기: 실제 도착 칸과 고른 스윙, 잔상을 쓰면 칠 좌우 반전 스윙(점선)
  let mir=null;
  if(ph==='zan'){const z=G.zan,k=G.bs.hand[z.ci];sh=shownOf(G.pend);arr=G.pend;card={k,r:z.r,c:z.c};const p=pat(k).map(s=>[...s].reverse().join(''));mir={p,r:z.r,c:N-1-z.c}}
  // 몸쪽 끝 줄(기다리면 몸에 맞는 공): 투구·타격 단계에 빗금으로
  const hbc=ph==='pitch'?hbpC():(ph==='bat'||ph==='zan')&&G.pend?(G.pend.hbC!=null?G.pend.hbC:hbpC()):-1;
  const at=(p,r,c)=>p&&p.r===r&&p.c===c;let out='';
  for(let r=0;r<N;r++)for(let c=0;c<N;c++){
    let cl='c'+(inZ(r,c)?' z':'')+(c===hbc?' hb':''),inner='';
    if(ph==='pitch'&&G.draft.pk&&!validS(r,c,G.draft.e))cl+=' no';
    if(card){const v=cover(card.k,card.r,card.c,r,c,card.pin);if(v)cl+=' '+v}
    if(mir){const y=r-mir.r+1,x=c-mir.c+1,ch=y>=0&&y<3&&x>=0&&x<3?mir.p[y][x]:'.';if(ch!=='.')cl+=' m'+ch}
    const gl=gh[r+','+c]||[],ups=gl.filter(x=>x.includes('class="up"')).length,dns=gl.filter(x=>x.includes('class="dn"')).length;
    // 칸 전체가 같은 득실이면 칸 배경/테두리로, 섞여 있으면 글자마다 테두리로
    let lab=gl.length>1?gl.map(x=>`<u>${x}</u>`).join(''):gl.join('');const same=at(pv,r,c)&&at(sh,r,c);
    let gk='';if(gl.length&&!at(sh,r,c)&&(ups===gl.length||dns===gl.length)){gk=ups?' tu':' td';lab=lab.replace(/<i class="(up|dn)">|<\/i>/g,'')}
    if(same)cl+=' same';
    if(at(pv,r,c)&&!same)inner+='<span class="pv"></span>';
    if(lab&&!at(sh,r,c))inner+=`<span class="g${gk}">${lab}</span>`;
    if(at(sh,r,c))inner+=`<span class="sh${same?' same':''}">${lab}</span>`;
    if(at(tgt,r,c)||at(arr,r,c))inner+=`<span class="${arr?'ar':'tg'}"></span>`;
    out+=`<div class="${cl}" data-r="${r}" data-c="${c}">${inner}</div>`;
  }
  $('grid').innerHTML=out;
}

// ── 손패
function moveSvg(P,sz=46){
  const u=sz/5,sr=1,sc=2,ar=sr+P.up,ac=sc+P.arm,cx=c=>(c+.5)*u,cy=r=>(r+.5)*u;
  let g='';for(let r=0;r<5;r++)for(let c=0;c<5;c++)g+=`<rect x="${c*u+.5}" y="${r*u+.5}" width="${u-1}" height="${u-1}" fill="${r>=1&&r<=3&&c>=1&&c<=3?'#d9e4d0':'#eef2ea'}"/>`;
  return`<svg width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}" aria-hidden="true">${g}<line x1="${cx(sc)}" y1="${cy(sr)}" x2="${cx(ac)}" y2="${cy(ar)}" stroke="#555" stroke-width="1.5" stroke-dasharray="2 2"/><circle cx="${cx(sc)}" cy="${cy(sr)}" r="${u*.36}" fill="none" stroke="#333" stroke-width="1.6"/><circle cx="${cx(ac)}" cy="${cy(ar)}" r="${u*.3}" fill="#e23b2e"/></svg>`;
}
const pitchCard=(k,e,hd)=>{const P=PITCHES[k],b=baseMv(k,hd),m=e||b,ch=e&&(e.up!==b.up||e.arm!==b.arm);return`<b>${P.n}</b>${moveSvg(m)}<small${ch?' class="tired"':''}>${SPD[P.t]} · ${mv(m)}</small>`};
const swingCard=k=>`${mini(k,'calc(15px * var(--k))')}<b>${CARDS[k].n}</b>`;
function renderHand(){
  let cards=[];
  if(G.phase==='pitch'&&human(pt())){const pv=G.prev&&PITCHES[G.prev.pk].t,pub={};for(const e of G.rev||[])pub[e.k]=(pub[e.k]||0)+1;
    cards=G.pc[pt()].hand.map((k,i)=>{const dt=G.prev?Math.abs(PITCHES[k].t-pv):1,shown=pub[k]>0;if(shown)pub[k]--;
      return{a:'pk',v:i,on:G.draft.pi===i,h:pitchCard(k,mvOf(k))+(dt===0?'<em class="sb bad">같은 구속</em>':dt===2?'<em class="sb good">터널링</em>':'')+(shown?'<em class="pubt" title="카운터의 [수 읽기]·[패 엿보기]로 타자에게 공개된 카드">공개</em>':'')}})}
  else if(G.phase==='bat'&&human(bt()))cards=G.bs.hand.map((k,i)=>({a:'card',v:i,on:G.sel.ci===i,h:swingCard(k)}));
  const n=cards.length;
  // 타석·투구 화면에 들어올 때(공마다 한 번): 가지고 있던 카드는 가운데에 겹친 채에서 한꺼번에 부채꼴로 펼치고, 새로 받은 카드는 오른쪽 아래에서 날아와 꽂힘
  // 투수 구종 카드도 같은 방식(투구마다 한 번)
  const bat=G.phase==='bat'&&human(bt()),pit=!bat&&G.phase==='pitch'&&human(pt()),key=bat?'b'+G.pseq:pit?'p'+G.pseq:null;
  const ent=key&&UI.handP!==key,nw0=ent?Math.min(n,(bat?G.bs.newN:G.pc[pt()].newN)||0):0,fx=ent&&!reduced(),nw=fx?nw0:0;
  if(key)UI.handP=key;
  // 소리(동작 줄이기와 무관): 손패를 전부 새로 받으면 카드 섞는 소리, 몇 장만 받으면 날아오는 카드마다 한 장 소리
  if(nw0&&nw0>=n)sfxFile('shuffle');else for(let j=0;j<nw0;j++)sfxFile('slide',fx?.22+j*.13:j*.13);
  const anim=i=>!fx?'':i<n-nw?[' fan',0]:[' draw',.22+(i-(n-nw))*.13];
  $('hand').innerHTML=cards.map((x,i)=>{const o=i-(n-1)/2,a=anim(i);return`<button class="hc${x.on?' on':''}${a?a[0]:''}" data-act="${x.a}" data-v="${x.v}" style="--x:${(o*64).toFixed(0)}%;--y:${(o*o*5).toFixed(0)}px;--r:${(o*6).toFixed(1)}deg;z-index:${x.on?9:i+1}${a?`;--d:${a[1].toFixed(2)}s`:''}">${x.h}</button>`}).join('');
}

// ── HUD
// 수비 연출이 처음 재생되는 동안 HUD는 플레이 전 상태를 보여주고, 아웃은 도장이 찍힐 때마다 하나씩 늘린다
let HUDV=null;
function renderHud(){
  const V=HUDV||{outs:G.outs,score:G.score,bases:G.bases,balls:G.balls,strikes:G.strikes};
  const dots=(n,m,cl)=>Array.from({length:m},(_,i)=>`<i class="${cl}${i<n?' on':''}"></i>`).join('');
  const base=(x,y,on)=>`<polygon points="${x},${y-6} ${x+6},${y} ${x},${y+6} ${x-6},${y}" fill="${on?'#f5c518':'none'}" stroke="${on?'#f5c518':'#8a97a8'}" stroke-width="1.6"/>`;
  const pips=t=>`<span class="mo${G.mo[t]>=MO_NEED?' full':''}" role="img" aria-label="기세 ${G.mo[t]}/${MO_MAX} (필살기 ${MO_NEED}마다 한 번)"><i style="width:${(G.mo[t]/MO_MAX*100).toFixed(0)}%"></i></span>`;
  $('hud').innerHTML=`<div class="sc"><span><i style="background:${TCOL[0][0]}"></i>원정</span><b>${V.score[0]}</b>${pips(0)}<span><i style="background:${TCOL[1][0]}"></i>홈</span><b>${V.score[1]}</b>${pips(1)}</div>
  <div class="mid"><div class="inn"><b>${G.inning}</b><span>회${G.half?'말':'초'}</span></div><svg class="dia" viewBox="0 0 40 26" role="img" aria-label="주자 상황">${base(20,7,V.bases[1])}${base(8,18,V.bases[2])}${base(32,18,V.bases[0])}</svg></div>
  <div class="cnt"><div><em>B</em>${dots(V.balls,3,'b')}</div><div><em>S</em>${dots(V.strikes,2,'s')}</div><div><em>O</em>${dots(Math.min(2,V.outs),2,'o')}</div></div>
  <button class="quit" data-act="quit" aria-label="경기 나가기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4H6v16h8M10 12h10M16 8l4 4-4 4"/></svg><span>나가기</span></button>`;
  const sv=seenSta(),sg=stgOf(sv);
  $('sta').innerHTML=`<span style="white-space:nowrap">${TEAM[pt()]} <span class="btnm">${PCARDS[G.pk[pt()]].n}</span></span><i><b style="width:${sv/STA_MAX*100}%" class="s${sg}"></b></i><span class="s${sg}t">${sv} · ${STG[sg]}</span>`;
  const act=G.over?'경기 종료':G.phase==='pitch'?`${TEAM[pt()]} 투구`:G.phase==='bat'||G.phase==='zan'?`${TEAM[bt()]} 타격`:'판정';
  const bo=G.li[bt()]%9,pk=G.lu&&G.lu[bt()][bo],P=pk&&PLAYERS[pk];
  $('tag').innerHTML=`<b>${act}</b> · ${TEAM[bt()]} ${bo+1}번${G.lpos?` ${G.lpos[bt()][bo]}`:''}${P?` ${P.n}`:' 타자'}${G.msg?` · ${G.msg}`:''}`;
}

// ── 미션 표시: 경기 화면 왼쪽 위에 반투명으로
function renderMis(){
  const el=$('mistag'),M=G.mis;
  if(G.over||!M||!M.pick){el.hidden=true;return}
  const X=MISSIONS[M.pick],dn=hideP()?G.pv.done:!!M.done;el.hidden=false;el.classList.toggle('done',dn);
  el.innerHTML=`<b>${dn?'미션 달성':'투수 미션'}</b> · ${X.n}<br>${X.d} → ${kwFmt(X.rw)}`;
}
// ── 지금 타자의 특성·필살기: 미션 아래에. 누르면 필살기 설명을 펼침
function renderBat(){
  const el=$('battag'),P=G&&!G.over&&!(G.phase==='result'&&G.res&&G.res.def)&&PLAYERS[batKey()];
  if(!P){el.hidden=true;return}el.hidden=false;el.classList.toggle('open',!!UI.btx);
  const C=CLS[P.c];el.innerHTML=`<b class="btnm">${P.n}</b> ${clsTag(batKey())}${P.tr?` · 특성 ${trLine(P)}`:''}${UI.btx&&C?`<br><b>[${C.n}]</b> 타격: ${kwFmt(C.bat)} 수비: ${C.def}${kwNote((P.td||'')+' '+C.bat+' '+P.sd)}`:''}<br>필살기 <b>[${P.sp}]</b> ${UI.btx?kwFmt(P.sd):'<span class="more">설명 ▾</span>'}`;
}
// 이번 타석에 켜진 타자 필살기 이름
const bspOn=()=>{const A=G.bsa||{},L=[];for(const x of BSP_ON)if(A[x]&&!(x==='clark'&&A.clarkUsed)){const k=RUN_SP[x]?G.bases.find(b=>pX(b)===x):batKey(),P=PLAYERS[k];if(P)L.push(P.sp+(x==='dom'?` ${A.domN||0}/${DOM_WIN}`:''))}return L.length?`<b class="gold">${L.join(' · ')}</b>`:''};
// ── 아래 조작줄: 꼭 필요한 말만
const infoBtn='<button class="infobtn" data-act="info">정보</button>';
// 왼손잡이 모드(설정): 필살기·도루·특성 버튼을 왼쪽에
// 도루 유지하기(설정): 타석이 바뀌어도 도루 ON 유지
const prefGet=k=>{try{return localStorage.getItem(k)==='1'}catch(e){return false}};
const PREF={lefty:prefGet('sbb-lefty'),stealKeep:prefGet('sbb-stlkeep')};
function renderAct(){let mo='',sp='',vis='',tog='',stl='';
  let h='';
  const waitP=G.mode==='online'&&!G.over&&((G.phase==='pitch'&&!human(pt()))||((G.phase==='bat'||G.phase==='zan')&&!human(bt())));
  if(waitP){
    h=`${!NET.peer?'<p class="hint red"><b>상대 연결이 끊겼어요.</b> 다시 들어오면 이어져요.</p>':''}<div class="row1"><p class="wait" style="flex:1"><span class="dot"></span>${G.phase==='pitch'?(G.mis.pick?'상대 투수가 공을 고르는 중…':'상대 투수가 미션을 고르는 중…'):'상대 타자가 카드를 고르는 중…'}</p>${infoBtn}</div>`;
  }
  else if(G.over){const[a,b]=G.score;h=`<div class="row1"><p class="big" style="flex:1">${G.win!=null?TEAM[G.win]+' 승리 (투수가 쓰러짐)':a===b?'무승부':(a>b?'원정':'홈')+' 승리'} · ${a} : ${b}</p></div><div class="row1"><button class="pri" data-act="new">경기 종료</button>${infoBtn}</div>`}
  else if(G.phase==='pitch'){
    const d=G.draft,M=G.mis,sg=curStg(),cost=d.pk?pitchCost(d.pk,d.sp):0;
    if(!M.pick){mo=`<div class="mbox"><p class="mt">이번 타석 투수 미션</p><p class="ms">하나를 고르세요 · 타자에게도 공개돼요</p>${M.offer.map(k=>`<button data-act="mis" data-v="${k}"><b>${MISSIONS[k].n}</b><span>${MISSIONS[k].d}</span><em>→ ${kwFmt(MISSIONS[k].rw)}</em></button>`).join('')}</div>`;
      h=`<p class="hint"><b>화면 가운데에서 미션을 고르세요</b></p><div class="row1"><span style="flex:1"></span>${infoBtn}</div>`}
    else{
      const pkTip=canPick()?' · 카드를 위로 던지면 견제':'';
      const tip=!d.pk?'구종 카드를 고르세요'+pkTip:`${tunnel(d).t}<br>화면을 밀어 출발 칸 조정 · <b>화면을 탭하면 투구</b>${pkTip}${G.prev?`<br><small>직전 공과 같은 칸에 보이면 <b class="red">같은 구속</b>은 타자 ${kwFmt('[강화]')}, <b class="grn">터널링</b>은 타자 ${kwFmt('[약화]')} (체력 −2)</small>`:''}`;
      h=`<p class="hint">${sg?`<b class="${sg>1?'red':'gold'}">${STG[sg]}</b> · `:''}${tip}${cost>1?' · <b class="red">체력 −2</b>':''}</p>
`;
      if(G.mo[pt()]>=MO_NEED)sp=`${spOpts(pt()).map(k=>`<button class="${d.sp===k?'on':''}${SP[k].own?' own':''}" data-act="psp" data-v="${k}" title="${SP[k].d}">${SP[k].n}</button>`).join('')}`;
      const vb=canVisit()?'<button data-act="visit" title="구종 덱을 모두 다시 섞고 손패를 새로 뽑아요 (수비 이닝마다 1번)">타임아웃</button>':'';
      // 가로 화면은 타임아웃 버튼을 무대 아래 여백에 띄워 오른쪽 패널(손패) 자리를 확보
      if(LAND.matches)vis=vb;else h+=`      <div class="row1">${vb}<span style="flex:1"></span>${infoBtn}</div>`;
    }
  }else if(G.phase==='bat'){
    const s=G.sel,ps=G.prev&&G.prev.s,cs=shownOf(G.pend),same=ps&&ps.r===cs.r&&ps.c===cs.c,pd=G.pend;
    const bx=pX(batKey()),Q=G.prev&&PITCHES[G.prev.pk];
    const notes=[pd.stg?`<b class="${pd.stg>1?'red':'gold'}">투수 ${STG[pd.stg]}</b>`:'',pd.hide&&pd.hide.length?`${kwFmt('[간파]')} ${pd.hide.map(k=>PITCHES[k].n).join('·')} 아님`:'',pd.zk?`<b class="blue">[정확한 눈]</b> 이번 공은 ${pd.zk==='S'?'스트라이크':'볼'}`:'',
      G.bsa.metro?`<b class="blue">[완벽한 박자]</b> 구속 변화 ${kwFmt('[강화]')}`:same?`<b class="blue">같은 위치</b> 같은 구속 ${kwFmt('[강화]')}${cX(batKey())==='laser'?'':`, 2단계 차이 ${kwFmt('[약화]')}`}`:'',
      !G.bsa.metro&&Q&&bx==='val'?`<b class="blue">[육감]</b> 직전 공(${Q.n})과 같은 구속 ${kwFmt('[강화]')}`:'',!G.bsa.metro&&Q&&bx==='metro'?`<b class="blue">[템포]</b> 직전 공(${Q.n})과 같은 구종 ${kwFmt('[강화]')}`:'',
      G.linkOn&&!G.swung?`<b class="blue">[연결]</b> 첫 스윙 ${kwFmt('[강화]')}`:'',
      G.rev&&G.rev.length?`<b class="blue">투수 손패 공개</b> ${G.rev.map(e=>PITCHES[e.k].n).join('·')}`:'',
      ptX()==='spin'&&G.strikes===2?`<b class="red">투수 [회전력]</b> 움직임 2칸 구종은 빗맞으면 헛스윙`:'',
      Object.keys(G.psa||{}).filter(k=>k!==pd.sp).map(k=>`<b class="red">투수 [${SP[k].n}]</b>`).join(' · '),pd.eye?'<b class="gold">동체 시력</b>':'',pd.zero?`<b class="gold">퍼스트 스트라이크</b> ${inZ(pd.r,pd.c)?'존 안 · 도착 칸 공개':'아무것도 안 보임 → 볼'}`:'',pd.dstl?'<b class="gold">딜레이드 스틸</b>':'',bspOn()].filter(Boolean).join(' · ');
    const tip=s.ci==null?'카드를 고르세요 · 카드를 위로 던지면 기다리기':'화면을 밀어 위치 조정 · <b>화면을 탭하면 스윙</b> · 카드를 위로 던지면 기다리기';
    h=`<p class="hint">${notes?notes+'<br>':''}${tip}</p>
`;
    {const o=bspOpts();if(o.length)sp=`${o.map(k=>`<button data-act="bsp" data-v="${k}" title="${PLAYERS[k].sd}">${PLAYERS[k].sp}${k!==batKey()?` <small>${PLAYERS[k].n}</small>`:''}</button>`).join('')}`}
    // 특성 켜기·끄기, 도루 지시: 필살기 버튼 아래(필살기보다 수수하게)
    if(human(bt())){tog=trTogOpts().map(k=>{const on=trOn(k),tw=pX(k)==='twin';return`<button class="tog${on?' on':''}" data-act="trt" data-v="${k}" aria-pressed="${on}" title="${tw?'켜면 좌타석 · 이번 공부터 바로 적용 (몸에 맞는 공 줄은 투구 때 타석 기준)':PLAYERS[k].td}">${TR_TOG[pX(k)].lab||PLAYERS[k].tr}</button>`}).join('');stl=(canSteal()?(o=>`<button class="tog${o?' on':''}" data-act="steal" aria-pressed="${!!o}" title="켜면 공마다 모든 주자가 다음 베이스로 뜁니다(볼·스트라이크일 때만). 타석이 바뀌면 꺼져요">도루</button>`)(stlOf(bt()).on):'')}
    h+=`    <div class="row1" style="justify-content:flex-end">${infoBtn}</div>`;
  }else if(G.phase==='zan'){
    h=`<p class="hint"><b class="gold">실제 공이 보입니다</b> · 빨간 점이 실제 도착 칸<br>[잔상]을 쓰면 반대 타석으로 바꿔 점선처럼 좌우가 뒤집힌 스윙으로 칩니다 (기세 ${MO_NEED})</p>
    <div class="row1"><button class="pri" data-act="zan" data-v="0">그대로 치기</button><button class="infobtn" data-act="info">정보</button></div>`;
    sp=`<button data-act="zan" data-v="1" title="${PLAYERS[batKey()].sd}">잔상</button>`;
  }else{
    const R=G.res;
    h=`<div class="row1">${R.def?'<button data-act="replay">다시 보기</button>':''}<button class="pri" data-act="next">${!R.end?'다음 투구':finNow()?'경기 종료':G.outs>=3?'공수 교대':'다음 타자'}</button><button class="infobtn" data-act="info">정보</button></div>`;
  }
  $('act').innerHTML=h;
  // 필살기 버튼은 무대 위에 띄운다(조작줄 높이가 늘어 무대가 작아지지 않게)
  const sb=$('spbox');sb.innerHTML=sp;sb.hidden=!sp;
  for(const[id,x]of[['togbox',tog],['stlbox',stl]]){const el=$(id);el.innerHTML=x;el.hidden=!x}$('game').classList.toggle('lefty',PREF.lefty);
  const vx=$('visbox');vx.innerHTML=vis;vx.hidden=!vis;
  const ov=$('misov');ov.innerHTML=mo;ov.hidden=!mo;
}
// ── 정보: 넓은 화면은 좌우에, 좁은 화면은 아래에서 올라오는 창으로
const UI={sheet:null};
const LAND=matchMedia('(orientation:landscape) and (max-height:520px)');
const resSteps=()=>{const R=G.res;if(!R||G.phase!=='result')return'<p class="muted">판정이 끝나면 과정이 여기에 나와요.</p>';const all=[...R.steps,...(R.def?R.def.ev:[]),...(R.mo||[])];return`<ol class="steps">${all.map(x=>`<li>${kwFmt(x)}</li>`).join('')}</ol>`};
const INFO={pit:['투수 구종',()=>repBox()],deck:['타자 덱',()=>deckBox()],log:['타석 기록',()=>logBox()],lu:['라인업',()=>luBox()]};
function renderInfo(){
  $('sideL').innerHTML=`<h3>${TEAM[pt()]} 투수 구종</h3>${repBox()}<h3>라인업</h3>${luBox()}`;
  $('sideR').innerHTML=`<h3>${TEAM[bt()]} 타자 덱</h3>${deckBox()}<h3>타석 기록</h3>${logBox()}`;
  if(LAND.matches&&!UI.sheet)UI.sheet='lu'; // 가로 화면은 정보 창을 늘 펼침
  const sh=$('sheet');sh.hidden=!UI.sheet;if(!UI.sheet)return;
  // 내용이 같으면 다시 그리지 않음(누르는 도중 버튼이 바뀌어 탭이 씹히지 않게)
  const set=(id,h)=>{const el=$(id);if(el._h!==h){el._h=h;el.innerHTML=h}};
  set('sheetTabs',Object.entries(INFO).map(([k,[n]])=>`<button class="${UI.sheet===k?'on':''}" data-act="tab" data-v="${k}">${n}</button>`).join(''));
  set('sheetBody',INFO[UI.sheet][1]());
}
function renderOverlay(){
  let t='',sub='';
  if(G.over)t='경기 종료';
  else if(G.phase==='result'&&G.res.pick){t=G.res.end;sub=`${G.res.b}루 주자 아웃`}
  else if(G.phase==='result'){const R=G.res,P=PITCHES[R.pk];t=R.end||{S:'스트라이크',B:'볼',F:'파울'}[R.call];sub=`${P.n} · ${SPD[P.t]}${R.runs?` · ${R.runs}점 득점`:''}${R.mo?`<br>${R.mo.join(' · ')}`:''}`}
  $('resov').innerHTML=t?`<b>${t}</b>${sub?`<span>${sub}</span>`:''}`:'';
  $('resov').hidden=!t;
}

// ── 정보 서랍
// 라인업: 지금 타자(수비 팀은 다음 타자)부터 차례로. 공격·수비 팀 타순과 수비 위치, 선수마다 특성·필살기. 지금 타자는 강조
function luBox(){
  const one=t=>{const cur=t===bt()?G.li[t]%9:-1;return`<h4 class="luh"><i style="background:${TCOL[t][0]}"></i>${TEAM[t]} ${t===bt()?'(공격)':'(수비)'}</h4><ol class="lulist">${Array.from({length:9},(_,j)=>(G.li[t]+j)%9).map(i=>{const k=G.lu[t][i],P=PLAYERS[k];return`<li class="${i===cur?'now':''}${P?' cb-'+P.c:''}">${P?`<span class="lucard bcw">${batCard(k)}</span>`:'<span class="lucard emp"></span>'}<div><p class="lutop"><span class="no">${i+1}</span><span class="ps">${G.lpos[t][i]}</span>${P?` <b>${P.n}</b> <small>${P.bat}타${pX(k)==='twin'?' (스위치)':''}</small>`:''}${i===cur?' <em>타석</em>':''}</p>${P?`${P.tr?`<p>${trLine(P,1)}</p>`:''}<p class="lsp"><b>필살기 [${P.sp}]</b> ${kwFmt(P.sd)}</p>`:'<span class="muted">비어 있음</span>'}</div></li>`}).join('')}</ol>`};
  return one(bt())+one(pt());
}
function deckBox(){
  const b=G.bs,cnt=a=>a.reduce((m,k)=>(m[k]=(m[k]||0)+1,m),{}),x=cnt(b.disc),all=G.deck[bt()];
  return`<table><thead><tr><th>카드</th><th>모양</th><th class="n">최초</th><th class="n">사용·버림</th></tr></thead><tbody>${Object.keys(all).map(k=>`<tr><td>${CARDS[k].n}</td><td>${mini(k,8)}</td><td class="n">${all[k]}</td><td class="n">${x[k]||0}</td></tr>`).join('')}</tbody></table><p class="muted">덱 ${b.draw.length}장 · 손패 ${b.hand.length}장. 남은 카드 구성은 비공개.${b.draw.length?'':' 덱이 바닥나서 이제부터는 안간힘(진한 칸 1개) 카드만 받아요.'}</p>`;
}
const pcHead=t=>{const k=G.pk[t],Q=PCARDS[k];return`<div class="pchd"><span class="lucard bcw">${pitCard(k)}</span><div><p class="lutop"><b class="btnm">${Q.n}</b> ${Q.hand==='L'?'좌투':'우투'}</p><p><b>[${Q.tr}]</b> ${kwFmt(Q.td)}</p><p><b>필살기 [${Q.sp}]</b> ${kwFmt(Q.sd)}</p></div></div>`};
const repBox=()=>{const t=pt(),hp=hideP(),sta=seenSta(),stg=G.phase==='pitch'?curStg():G.pend?G.pend.stg:curStg(),pc=G.pc[t],dsc=hp?G.pv.disc:pc.disc,used=k=>dsc.filter(x=>x===k).length;return`${pcHead(t)}<p class="muted">체력 ${sta}/${STA_MAX} · ${STG[stgOf(sta)]} · 이번 이닝 타임아웃 ${G.visit[t]?'남음':'사용함'} · 투수 덱 ${pc.draw.length}장, 손패 ${hp?G.pv.hand:pc.hand.length}장</p><table><thead><tr><th>구종</th><th>구속</th><th>움직임</th><th class="n">최초</th><th class="n">사용</th></tr></thead><tbody>${G.pit[t].map(k=>{const e=effMv(k,stg),P=PITCHES[k],ch=e.up!==P.up||e.arm!==P.arm,u=used(k),out=u>=G.pdeck[t][k];return`<tr${out?' class="gone"':''}><td>${P.n}${out?' <span class="muted">(소진)</span>':''}</td><td>${SPD[P.t]}</td><td>${mv(e)}${ch?` <span class="muted">(원래 ${mv(P)})</span>`:''}</td><td class="n">${G.pdeck[t][k]}</td><td class="n">${u}</td></tr>`}).join('')}</tbody></table><p class="muted">소진된 구종은 다시 섞일 때까지 던질 수 없어서 후보 칸에서도 빠져요.</p>`};
// 타석 기록: 이번 타석부터 거슬러 올라가며 투구(구종·높이·타격 결과)와 견제, 타석 결과(점수)
const evRes=e=>{
  const pts=e.runs?` <b class="gold">(${e.runs}점)</b>`:'';
  if(e.a==='take'){const t=e.call==='S'?'루킹 스트라이크':e.call==='H'?'몸에 맞는 공':'볼';return(e.end&&e.end!==t?`${t} → <b>${e.end}</b>`:t)+pts}
  // 맞힌 칸: 정타(진한 칸)·빗맞음(연한 칸). 아무 칸에도 안 맞았으면 결과(헛스윙 등)만
  const hit=(e.bunt?'기습 번트':e.cv==='D'?'정타':e.cv==='L'?'빗맞음':'')+(e.sh&&e.cv?'(흔들림)':'');
  const t=e.call==='X'?`<b>${e.end}</b>`:(e.call==='S'?'헛스윙':e.call==='B'?'볼':'파울')+(e.end?` → <b>${e.end}</b>`:'');
  return`${hit?hit+' · ':''}${t}${pts}`};
const abEnd=ab=>{const l=ab.ev[ab.ev.length-1];if(!l)return'';if(l.pick)return l.out?'견제사 · 공수 교대':'';const n=ab.ev.reduce((a,e)=>a+(e.runs||0),0);return l.end?`${l.end}${n?` (${n}점)`:''}`:n?`${n}점`:''};
const abBox=(ab,now)=>{let n=0;const P=PLAYERS[ab.bk],rows=ab.ev.map(e=>{
    if(e.pick)return`<tr class="pk"><td>견제</td><td>${BN[e.b]}</td><td></td><td>${e.out?`<b class="red">견제사</b> (${BN[e.b]} 주자 아웃)`:'리드 없음'}</td></tr>`;
    return`<tr><td>${++n}구</td><td>${PITCHES[e.pk].n}</td><td>${height(e.r)} ${inZ(e.r,e.c)?'존':'볼'}</td><td>${evRes(e)}${e.sp.length?` <span class="gold">[${e.sp.join('] [')}]</span>`:''}</td></tr>`}).join('');
  const end=abEnd(ab);
  return`<div class="ab${now?' now':''}"><p class="abh"><span>${now?'이번 타석 · ':''}${ab.inn}회${ab.half?'말':'초'} ${TEAM[ab.half]} · ${ab.no}번 ${P?P.n:''}</span>${end?`<b>${end}</b>`:''}</p>${rows?`<table><tbody>${rows}</tbody></table>`:'<p class="muted">아직 없어요.</p>'}</div>`};
const logBox=()=>{const H=G.hist||[];return(G.cur?abBox(G.cur,!G.over):'')+H.slice().reverse().map(ab=>abBox(ab)).join('')||'<p class="muted">아직 없어요.</p>'};

let animT=null,fxT=null,cutT=null;
function cutin(t,name,desc,done){const el=$('cut');SFX.special();if(reduced()){done&&done();return}
  el.classList.remove('inn');
  el.innerHTML=`<div class="band" style="--c:${TCOL[t][0]};--d:${TCOL[t][1]}"><small>${TEAM[t]} 필살기</small><b>${name}</b><span>${desc}</span></div>`;
  el.hidden=false;el.classList.remove('go');void el.offsetWidth;el.classList.add('go');
  clearTimeout(cutT);cutT=setTimeout(()=>{el.hidden=true;done&&done()},1150)}const TICK_MS=325;
let outT_=null,popT=null,autoT=null;
// 설정: 결과 자동 넘기기(기본 꺼짐)
const autoOn=()=>{try{return localStorage.getItem('sbb-auto')==='1'}catch(e){return false}};
function autoNext(ms){if(!autoOn()||!G||G.phase!=='result'||G.over)return;const R0=G.res;clearTimeout(autoT);
  autoT=setTimeout(()=>{if(G&&G.phase==='result'&&G.res===R0&&!G.over&&(!UI.sheet||LAND.matches)){next();try{netPump()}catch(e){}}},ms)}
// 득점 전광판: 어두운 반투명 바탕에 '원정 N : N 홈'. 득점한 쪽 숫자가 위로 밀려 올라가며 바뀜.
// 홈런이면 룰렛처럼 숫자가 빠르게 지나가다 결과에서 멈춤
function scorePop(t,from,to,hr){SFX.score(hr);if(reduced())return;const el=$('spop');if(!el)return;
  const a=from[t],b=to[t];let seq=[];for(let v=a;v<=b;v++)seq.push(v);
  if(hr){seq=[a];for(let i=0;i<14;i++)seq.push(Math.floor(Math.random()*10));seq.push(b)}
  const dur=hr?1.5:.45+.3*(seq.length-2),hold=dur*1000+900;
  const num=i=>i===t?`<span class="win"><span class="sstrip" style="--n:${seq.length-1};--d:${dur}s">${seq.map(v=>`<i>${v}</i>`).join('')}</span></span>`:`<span class="win"><span class="sstrip"><i>${to[i]}</i></span></span>`;
  el.innerHTML=`<div class="sboard${hr?' hr':''}"><span class="tm"><i style="background:${TCOL[0][0]}"></i>${TEAM[0]}</span>${num(0)}<em>:</em>${num(1)}<span class="tm">${TEAM[1]}<i style="background:${TCOL[1][0]}"></i></span></div>`;
  el.hidden=false;el.classList.remove('go');void el.offsetWidth;el.classList.add('go');
  const sc=$('hud').querySelectorAll('.sc b')[t];if(sc){sc.classList.remove('bump');void sc.offsetWidth;sc.classList.add('bump')}
  clearTimeout(popT);popT=setTimeout(()=>{el.classList.add('bye');popT=setTimeout(()=>{el.hidden=true;el.classList.remove('bye')},260)},hold)}
// 공수 교대 / 경기 종료 연출
// 경기 끝: 정규 이닝 이후 말 공격에서 홈이 앞서는 순간(끝내기), 또는 3아웃에 승부가 갈린 경우. 동점이면 연장
const finNow=()=>G.half===1&&G.inning>=G.inn&&G.score[1]>G.score[0]||G.outs>=3&&G.inning>=G.inn&&(G.half===1?G.score[0]!==G.score[1]||G.inning>=lastInn():G.score[1]>G.score[0]);
function inningCut(kind,delay=0,inn=G.inning,hf=G.half,sc=[...G.score]){if(reduced())return;const nb=hf===0?1:0;
  setTimeout(()=>{const el=$('cut');const w=G.win!=null?G.win:sc[0]===sc[1]?-1:sc[0]>sc[1]?0:1,t=kind==='end'?Math.max(0,w):nb;
    const ni=hf===0?inn:inn+1,ex=ni>G.inn?'연장 ':'',nxt=hf===0?`▼ ${ex}${inn}회 말 · ${TEAM[1]} 공격`:`▲ ${ex}${inn+1}회 초 · ${TEAM[0]} 공격`;
    el.innerHTML=kind==='end'?`<div class="iband" style="--c:${TCOL[t][0]}"><small>${TEAM[0]} ${sc[0]} : ${sc[1]} ${TEAM[1]}</small><b>경기 종료</b><span class="nx">${w<0?'무승부':TEAM[w]+' 승리'}</span></div>`
      :`<div class="iband" style="--c:${TCOL[t][0]}"><span class="o3"><i></i><i></i><i></i></span><b>공수 교대</b><span class="nx">${nxt}</span></div>`;
    el.hidden=false;el.classList.add('inn');el.classList.remove('go');void el.offsetWidth;el.classList.add('go');
    clearTimeout(cutT);cutT=setTimeout(()=>{el.hidden=true;el.classList.remove('inn')},1700)},delay)}
// mini: 다시 보기용. 화면 위쪽에 작은 띠로만 표시(번쩍임·고리·흔들림 없음)
function outStamp(sub,three,big='아웃!',mini=false){const el=$('outst');if(reduced())return;
  el.innerHTML=`<div class="fl"></div><div class="rg"></div><b class="${big.length>4?'lg':''}">${big}</b>${sub?`<span>${sub}</span>`:''}${three?`<em>${three}</em>`:''}`;el.classList.toggle('three',!!three);el.classList.toggle('rp',!!mini);el.hidden=false;el.classList.remove('bye');
  const st=$('stage');st.classList.remove('punch','shake');if(!mini){void st.offsetWidth;st.classList.add('punch')}
  clearTimeout(outT_);outStamp.until=performance.now()+1350;outT_=setTimeout(()=>{el.classList.add('bye');outT_=setTimeout(()=>{el.hidden=true;el.innerHTML=''},300)},1050)}
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function playField(df,first){
  cancelAnimationFrame(animT);playField.stop&&playField.stop();playField.tok={};const svg=$('fieldsvg');
  HUDV=first&&df.o0!=null&&!reduced()?{outs:df.o0,score:df.s0,bases:df.b0,balls:df.k0[0],strikes:df.k0[1]}:null;renderHud();
  const pl=df.pl,TH=pl?pl.throws.map(th=>throwVis(pl,th)):[],end=Math.max(df.fd.t,...TH.map(v=>v.va),...(pl?pl.rs.map(x=>x.arr):[0]))+.6;
  svg.innerHTML=stadium(CAMS.def)+'<g id="dyn"></g>';const dyn=$('dyn');
  // 다시 보기: 확대는 약하게(lite), 판정 순간 멈춤도 짧게
  svg.classList.toggle('lite',!first);
  const show=t=>{GL3.re=()=>{dyn.innerHTML=sceneDef(df,t)};GL3.re()};
  $('resov').hidden=true;
  if(reduced()){$('resov').hidden=false;return show(end)}
  const tf=df.fd.t,t0=df.fd.tk?0:-PRE,FAST=1,cg=df.fd.caught&&!(pl&&pl.closes.length),cl=pl&&pl.closes[0]||(cg?{T:tf}:null),T=cl?(cl.x?closeCall(cl):cl.T):0;let t=t0,last=null,hold=0;
  const end2=cl?Math.max(end,T+1.2):end;
  if(cl){GL3.tgt=wp(cg?df.fd.pos:BASES[cl.base%4]);const bp=P3(...GL3.tgt,0,CAMS.def);svg.style.transformOrigin=`${(bp[0]/4).toFixed(1)}% ${((bp[1]+100)/7).toFixed(1)}%`}
  // 아웃이 확정되는 순간에 큰 '아웃!' 도장
  // 아웃마다 도장: 잡힌 뜬공 → 태그업 아웃(더블 플레이), 포스 아웃 → 병살
  const F=FIELD[df.fd.who][0],stamps=[];
  if(df.fd.caught)stamps.push({T:tf,big:'아웃!',sub:`${F} ${df.tr==='N'?'직선타':'플라이'} 아웃`});
  if(pl)pl.outs.forEach((o,i)=>{const n=stamps.length,x=o.x;stamps.push({T:outVis(pl,x)+.02,big:n?(df.fd.caught?'더블 플레이!':'병살!'):'아웃!',sub:x.bat?`${BN[o.base%4]} · 타자 아웃`:df.fd.caught?`${BN[o.base%4]} · 태그업 주자 아웃`:`${BN[o.base%4]} 포스 아웃`})});

  // 득점: 주자가 홈을 밟는 순간 점수판이 1점씩 오르고 작은 득점 표시
  const bat=1-pt(),runs=Math.max(0,G.score[bat]-(df.s0?df.s0[bat]:G.score[bat])),scorers=pl?pl.rs.filter(x=>x.fin>=4&&!x.out).map(x=>({T:x.st+BG*x.run*(x.fin-x.cur)-(x.lead||0)*x.run,dash:x.dash})).sort((a,b)=>a.T-b.T).map((o,i)=>({...o,ok:i<runs})).filter(o=>o.ok||o.dash):[];
  // 번개처럼으로 들어온 주자는 홈런처럼 점수 슬롯이 돌다가 멈춤. 3아웃으로 득점이 인정되지 않으면 그대로 멈춤
  let ri=0;const scoreDue=tt=>{while(ri<scorers.length&&tt>=scorers[ri].T){const o=scorers[ri++];if(HUDV&&first){const s0=[...HUDV.score],s=[...s0];if(o.ok)s[bat]++;HUDV={...HUDV,score:s};renderHud();scorePop(bat,s0,s,!!o.dash)}}};
  let si=0;const stampDue=tt=>{scoreDue(tt);while(si<stamps.length&&tt>=stamps[si].T){const S=stamps[si++];outStamp(S.sub,S.three,S.big,!first);if(HUDV){HUDV={...HUDV,outs:HUDV.outs+1};renderHud()}}};
  let done=false;
  const finish=()=>{if(done)return;done=true;cancelAnimationFrame(animT);clearTimeout(wd);t=end2;hold=0;try{show(end2)}catch(e){}
    stampDue(1e9);svg.classList.remove('closeup');
    // 다시 보기: 아래쪽 아웃 띠가 사라진 뒤에 결과 글씨를 띄움(같은 자리라 겹치지 않게)
    const wait=first?0:Math.max(0,(outStamp.until||0)-performance.now());
    if(wait){const tok=playField.tok;setTimeout(()=>{if(playField.tok===tok&&G&&G.phase==='result')$('resov').hidden=false},wait)}else $('resov').hidden=false;HUDV=null;renderHud();if(first)autoNext(1200)};
  // rAF가 멈추는 환경(백그라운드·저전력 등)에서도 결과가 반드시 나오게 하는 안전장치
  const wd=setTimeout(finish,end2*TICK_MS+4000);playField.stop=()=>{done=true;clearTimeout(wd);if(HUDV){HUDV=null;try{renderHud()}catch(e){}}svg.classList.remove('closeup');svg.style.transformOrigin=''};
  const step0=now=>{try{step(now)}catch(e){console.error(e);finish()}};
  const step=now=>{
    if(done)return;
    if(last==null)last=now;const dt=Math.min(50,now-last);last=now;
    if(hold>0)hold-=dt;
    else{const slow=cl&&t>T-1.1&&t<T+.02,rate=slow?(cg?.35:.22):t<tf?1:FAST;const nt=Math.min(end2,t+dt/TICK_MS*rate);
      if(cl&&t<T+.02&&nt>=T+.02)hold=first?(cg?750:900):450;t=nt}
    if(cl)svg.classList.toggle('closeup',t>T-1.1&&(t<T+.02||hold>0));
    stampDue(t);
    show(t);if(t<end2||hold>0)animT=requestAnimationFrame(step0);else finish()
  };
  animT=requestAnimationFrame(step0);
}
// 견제 연출: 판정 순간 느리게 + 베이스 확대, 심판 판정 뒤 잠깐 멈췄다가 원래 화면으로
const PICK_MS=3100;
function pickAnim(fx,done){
  cancelAnimationFrame(animT);playField.stop&&playField.stop();
  const svg=$('fieldsvg'),st=$('stage'),T=PICK_T,END=T+.35;
  // 판정 전에는 위쪽 정보줄에 결과가 미리 보이지 않게
  const hud=()=>{renderHud();$('tag').innerHTML=`<b>${TEAM[fx.ft]} 견제</b> · ${BN[fx.b]} 주자`};
  HUDV={outs:fx.o0,score:fx.s0,bases:fx.b0,balls:G.balls,strikes:G.strikes};hud();
  st.classList.add('def');$('grid').hidden=true;$('hand').hidden=true;$('sta').hidden=true;$('resov').hidden=true;for(const id of['spbox','togbox','stlbox'])$(id).hidden=true;
  $('act').innerHTML=`<p class="hint"><b>${TEAM[fx.ft]} 견제</b> · ${BN[fx.b]} 주자</p>`;
  svg.innerHTML=stadium(CAMS.def)+'<g id="dyn"></g>';const dyn=$('dyn');
  GL3.tgt=wp(BASES[fx.b]);const bp=P3(...GL3.tgt,0,CAMS.def);svg.style.transformOrigin=`${(bp[0]/4).toFixed(1)}% ${((bp[1]+100)/7).toFixed(1)}%`;
  let t=0,last=null,hold=0,called=false,fin=false;
  const finish=()=>{if(fin)return;fin=true;cancelAnimationFrame(animT);clearTimeout(wd);svg.classList.remove('closeup');svg.style.transformOrigin='';st.classList.remove('def');HUDV=null;playField.stop=null;done()};
  const call=()=>{if(called)return;called=true;if(fx.out){outStamp(`${BN[fx.b]} · 견제사`,'','아웃!');HUDV={...HUDV,outs:HUDV.outs+1,bases:HUDV.bases.map((o,i)=>i===fx.b-1?0:o)};hud()}};
  const wd=setTimeout(finish,PICK_MS+3000);
  playField.stop=()=>{fin=true;cancelAnimationFrame(animT);clearTimeout(wd);svg.classList.remove('closeup');svg.style.transformOrigin='';st.classList.remove('def');HUDV=null;playField.stop=null};
  const step=now=>{if(fin)return;try{
    if(last==null)last=now;const dt=Math.min(50,now-last)/1000;last=now;
    if(hold>0)hold-=dt;else{const slow=t>T-.5&&t<T+.02,nt=Math.min(END,t+dt*(slow?.4:1));if(t<T+.02&&nt>=T+.02)hold=.7;t=nt}
    svg.classList.toggle('closeup',t>T-.5&&(t<T+.02||hold>0));
    if(t>=T+.02)call();
    GL3.re=()=>{dyn.innerHTML=scenePick(fx,t)};GL3.re();
    if(t<END||hold>0)animT=requestAnimationFrame(step);else setTimeout(finish,250)}catch(e){console.error(e);finish()}};
  dyn.innerHTML=scenePick(fx,0);animT=requestAnimationFrame(step);
}
// 타격 순간 이펙트: 맞은 칸에서 섬광과 파편, 화면 흔들림, 공이 날아감
function impact(R,done){
  const st=$('stage'),fx=$('fx'),cell=$('grid').children[G.pend.r*N+G.pend.c];
  const a=st.getBoundingClientRect(),b=cell.getBoundingClientRect(),x=b.left-a.left+b.width/2,y=b.top-a.top+b.height/2,big=R.call==='X';
  const n=big?16:8;
  fx.innerHTML=`${big?'<div class="whiteout"></div>':''}<div class="burst${big?' big':''}${big&&R.inplay.hr?' hr':''}" style="left:${x}px;top:${y}px">${Array.from({length:n},(_,i)=>`<i style="--a:${(i*360/n+(i%2)*8).toFixed(0)}deg;--l:${i%2?.7:1}"></i>`).join('')}<u></u>${big?'<u class="r2"></u>':''}</div>${big?`<span class="fly" style="left:${x}px;top:${y}px;--dx:${(a.width/2-x).toFixed(0)}px;--dy:${(-y+a.height*.12).toFixed(0)}px"></span>`:''}`;
  fx.hidden=false;st.classList.remove('shake','punch');void st.offsetWidth;st.classList.add(big?'punch':'shake');
  clearTimeout(fxT);fxT=setTimeout(()=>{fx.hidden=true;fx.innerHTML='';st.classList.remove('shake','punch');done()},big?850:420);
}
function renderGame(){
  // 견제 연출이 기다리고 있으면 먼저 재생
  if(G.pickFx){const fx=G.pickFx;G.pickFx=null;if(!reduced()&&!G.over)return pickAnim(fx,()=>{if(G)renderGame()});if(fx.out)outStamp(`${BN[fx.b]} · 견제사`,'','아웃!')}
  const R=G.phase==='result'&&G.res;
  if(R&&!R.cutDone&&(R.psp||(R.bsp&&!R.bspShown))&&!reduced()){
    R.cutDone=true;HUDV=R.pre||null;renderHud();$('resov').hidden=true;$('act').innerHTML='<p class="muted">…</p>';$('hand').hidden=true;$('grid').hidden=false;$('fieldsvg').innerHTML=sceneBat(R.pre);renderGrid();
    const q=[];if(R.bsp&&!R.bspShown)q.push([bt(),PLAYERS[R.bsp].sp,PLAYERS[R.bsp].sd]);if(R.psp)q.push([pt(),SP[R.psp].n,SP[R.psp].d]);
    const go=()=>{const x=q.shift();if(!x){if(G&&G.res===R)renderGame();return}cutin(x[0],x[1],x[2],go)};
    return go();
  }
  // 인플레이 타구: 맞는 순간 타격음(한 번만)
  if(R&&R.call==='X'&&!R.batSnd){R.batSnd=1;sfxFile('bat')}
  if(R&&!R.fxDone&&(R.call==='X'||R.call==='F')&&!reduced()){
    R.fxDone=true;HUDV=R.pre||null;renderHud();$('resov').hidden=true;$('act').innerHTML='<p class="muted">…</p>';$('hand').hidden=true;$('grid').hidden=false;$('fieldsvg').innerHTML=sceneBat(R.pre);renderGrid();
    return impact(R,()=>{if(G&&G.res===R){R.cut=true;renderGame()}});
  }
  // 연출이 끝나면 HUD는 실제 상태로(수비 연출은 playField가 다시 정함)
  HUDV=null;renderHud();renderOverlay();renderAct();
  const def=G.phase==='result'&&G.res.def,pko=G.phase==='result'&&G.res.pick; // pko: 견제사 3아웃 결과(견제 마지막 장면을 그대로)
  $('stage').classList.toggle('def',!!(def||pko));$('stage').classList.toggle('bat',G.phase==='bat'&&human(bt()));$('grid').hidden=!!(def||pko)||G.over;$('sta').hidden=!!(def||pko)||G.over;$('hand').hidden=!(G.phase==='pitch'||G.phase==='bat');
  cancelAnimationFrame(animT);playField.stop&&playField.stop();
  const svg=$('fieldsvg');svg.classList.remove('cut');if(!def){svg.classList.remove('closeup');svg.style.transformOrigin=''}
  // 이닝이 끝나는 결과면 공수 교대(마지막이면 경기 종료) 연출: 수비 플레이는 연출이 끝난 뒤, 아니면 결과가 뜬 직후
  if(G.phase==='result'&&G.res&&!def&&!G.res.popDone&&G.res.s0){G.res.popDone=1;const b=1-pt(),n=G.score[b]-G.res.s0[b],s0=[...G.res.s0],s1=[...G.score],hr=G.res.end==='홈런';if(n>0)setTimeout(()=>scorePop(b,s0,s1,hr),350)}
  if(G.phase==='result'&&G.res&&!G.res.autoSet){G.res.autoSet=1;if(!def)autoNext(1800)}
  if(def){playField(G.res.def,!G.res.def.shown);G.res.def.shown=1;if(G.res.cut){G.res.cut=false;void svg.offsetWidth;svg.classList.add('cut')}}else if(pko)svg.innerHTML=stadium(CAMS.def)+`<g id="dyn">${scenePick(G.res.fx,PICK_T+.35)}</g>`;else svg.innerHTML=sceneBat();
  if(!G.over&&!pko)renderGrid();renderHand();
  renderMis();renderBat();renderInfo();
}

