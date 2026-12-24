// AI 투수·타자
// ── AI. 투수: 타자 덱의 카드 종류로 '한 장이 예상 도착 후보를 얼마나 덮을 수 있나'를 계산해 덮기 어려운 공을 고름
function dangerOf(gh,types){
  if(!gh.length)return 0;let best=0;
  for(const k of types)for(let r=0;r<N;r++)for(let c=0;c<N;c++){if(!swOk(k,r,c))continue;let d=0,l=0;for(const g of gh){const v=cover(k,r,c,g.r,g.c);if(v==='D')d++;else if(v==='L')l++}if(d+l*.15>best)best=d+l*.15}
  return best/gh.length;
}
function aiPitch(){
  // 타임아웃: 손패가 한 구종뿐이거나, 다 쓴 구종이 2개 이상이거나, 득점권 주자가 있는데 다 쓴 구종이 생기면
  {const t=pt(),gone=G.pit[t].length-possible(t).length;if(canVisit()&&(new Set(G.pc[t].hand).size<=1||gone>=2||gone>=1&&(G.bases[1]||G.bases[2])))doVisit(t)}
  const rep=[...new Set(G.pc[pt()].hand)],stg=curStg(),types=Object.keys(G.deck[bt()]),cands=[];
  {const h=G.pc[pt()].hand,dup=h.findIndex((k,i)=>h.indexOf(k)!==i);if(pickB()&&pickB()<=2&&!G.nolead&&h.length>=pHand(pt())&&dup>=0&&rnd()<.2){const hv=G.half,iv=G.inning;doPick(pt(),dup);if(G.phase!=='pitch'||G.half!==hv||G.inning!==iv||G.over)return false}}
  const full=G.mo[pt()]>=MO_NEED,risp=G.bases[1]||G.bases[2];let sp=full&&G.strikes===2&&rnd()<.8?'win':full&&risp&&rnd()<.6?'rise':null;
  // 투수 고유 필살기: 움직임형은 라이징 대신 절반쯤, 타석 지속형은 타석 초반, 나머지는 쓸 만할 때
  if(full){const ox=ptX(),ok=spOpts(pt()).includes(ox),h=G.pc[pt()].hand;
    if(ok&&sp==='rise'&&['spin','fall','rev'].includes(ox)&&rnd()<.5)sp=ox;
    else if(ok&&!sp&&G.log.length<=1&&(ox==='bolt'&&risp||ox==='anchor'&&G.bases[0]&&G.outs<2||ox==='tempo'&&G.bases.some(Boolean))&&rnd()<.6)sp=ox;
    else if(ok&&!sp&&(ox==='trio'&&G.mo[pt()]>=MO_NEED*2&&G.mis&&G.mis.pick&&!G.mis.done&&rnd()<.5||ox==='onepick'&&!h.includes(mainPk(pt()))&&rnd()<.6))sp=ox}
  const M=G.mis;
  for(const pk of rep)for(let r=0;r<N;r++)for(let c=0;c<N;c++){
    const e0=effFor(pk,stg,sp);if(!valid(pk,r,c,e0))continue;
    const p={pk,r,c,e:e0,stg,hide:[],poss:possible(pt())},gh=ghostsOf(p).filter(o=>inG(o.r,o.c));
    const reach=gh,z=inZ(r,c),far=!(r>=1&&r<=5&&c>=1&&c<=5);
    const zs=reach.length?reach.filter(o=>inZ(o.r,o.c)).length/reach.length:0;
    let s=-4*dangerOf(reach,types)*(.4+.6*zs); // 볼로 보이는 공은 타자가 잘 안 휘두르니 위험도 덜 셈
    if(z)s+=G.balls>=3?2.5:G.balls===2?1.2:.6;else s+=G.strikes===2?.4:0;
    // 타자는 후보가 모두 볼이면 그냥 기다린다 → 후보 중 존 비율(zs)로 '속이는 힘'을 본다
    if(z)s+=(1-zs)*.8;                                   // 볼처럼 보이는 스트라이크: 루킹 기대
    else{s+=zs*1.6+(G.strikes>G.balls?.6:0)-(1-zs)*(1.4+G.balls*.6);if(!zs)s-=2.5+(G.balls>=3?2:0)} // 다 볼로 보이면 그냥 볼
    if(far)s-=1.2;
    if(c===hbpC())s-=2.5; // 몸쪽 끝 줄: 타자가 기다리면 몸에 맞는 공
    if(G.prev){const m=tunnel(p).m;s+=m<0?.9:m>0?-.9:0}
    if(pitchCost(pk)>1)s-=G.sta[pt()]<=6?.6:.2;
    if(M&&M.pick&&!M.done&&misHit(M.pick,pk,r,c,e0))s+=1;
    if(M&&!M.done&&!G.log.length&&M.pick==='first'&&inZ(r,c))s+=.6;
    // 같은 타석에서 같은 도착 칸·같은 구종 반복은 감점(읽히기 쉬움)
    for(const [hr,hc,hk] of (G.aiRec||[]))s-=(hr===r&&hc===c?1.3:Math.abs(hr-r)+Math.abs(hc-c)===1?.4:0)+(hk===pk?.25:0);
    cands.push({pk,r,c,s,z,ok:z||zs>0});
  }
  // 혼합 전략: 볼카운트에 따라 먼저 '스트라이크로 갈지, 유인구(볼)로 갈지'를 확률로 정하고, 그 안에서 점수 비례로 고름
  const pb=G.balls>=3?(G.strikes===2?.2:.1):G.strikes===2?(G.balls===2?.35:.5):G.balls===2?.25:.38;
  const wantBall=rnd()<pb;let pool=cands.filter(x=>wantBall?(!x.z&&x.ok):x.z);if(!pool.length)pool=cands;
  const mx=Math.max(...pool.map(x=>x.s)),T=.55;pool=pool.filter(x=>x.s>mx-3);
  const w=pool.map(x=>Math.exp((x.s-mx)/T)),tot=w.reduce((a,b)=>a+b,0);let u=rnd()*tot,pick=pool[0];
  for(let i=0;i<pool.length;i++){u-=w[i];if(u<=0){pick=pool[i];break}}
  G.aiRec=[...(G.aiRec||[]),[pick.r,pick.c,pick.pk]].slice(-3);
  commitPitch(pick.pk,pick.r,pick.c,sp);
}
// 타자: 손패 카드 × 존 안 9자리 중 예상 도착 후보를 가장 많이 덮는 자리를 고르고, 가망이 낮으면 기다림
function aiBat(){
  const pd=G.pend;
  // 필살기: 쓸 수 있으면 대체로 바로 쓴다(동체 시력은 득점권이나 2스트라이크에서)
  // 올 오어 낫싱(타이푼)은 2스트라이크에서만(빗맞음·헛스윙이 어차피 삼진에 가까울 때)
  {const o=bspOpts().filter(k=>pX(k)!=='typhoon'||G.strikes===2);if(o.length){const k=o[rnd()*o.length|0],x=pX(k);
    if(x!=='luca'||G.bases[1]||G.bases[2]||G.strikes===2)if(rnd()<.7)useBsp(k)}}
  // 정확한 눈(루카): 스트라이크·볼을 알면 그쪽 후보만 보고, 볼이면 기다림
  let gh=ghostsOf(G.pend).filter(o=>inG(o.r,o.c));const zB=pd.zk==='B'&&!pd.eye;if(pd.zk==='S'&&!pd.eye){const f=gh.filter(g=>inZ(g.r,g.c));if(f.length)gh=f}
  const b=G.bs,n=gh.length||1,two=G.strikes===2,wl=two?.6:.12;let best=null;
  b.hand.forEach((k,ci)=>{for(let r=0;r<N;r++)for(let c=0;c<N;c++){if(!swOk(k,r,c))continue;let v=0;for(const g of gh){const x=cover(k,r,c,g.r,g.c);v+=x==='D'?1:x==='L'?wl:0}v/=n;if(!best||v>best.v||(v===best.v&&rnd()<.3))best={v,ci,r,c}}});
  const zs=gh.filter(g=>inZ(g.r,g.c)).length/n,takeP=(1-zs)*(two?.2:.75)+(G.balls===3?.1:0);
  if(zB||!best||(best.v<.25&&!two&&rnd()<.85)||rnd()<takeP*(best.v<.5?1:.3)){
    const val=k=>CARDS[k].p.join('').split('').reduce((a,ch)=>a+(ch==='D'?3:ch==='L'?1:0),0);
    let wi=0;b.hand.forEach((k,i)=>{if(val(k)<val(b.hand[wi]))wi=i});return{type:'take',ci:wi}}
  return{type:'swing',ci:best.ci,r:best.r,c:best.c};
}

// [도루]로 뛰는 주자(선수 키 목록): 도루 버튼(ON이면 1·2루 주자 모두)
function stealers(){return stlOf(bt()).on?[G.bases[0],G.bases[1]].filter(Boolean):[]} // 도루 ON이면 1·2루 주자 모두(3루 주자 홈스틸은 특성·필살기로만, 여기에 넣으면 됨)
// 이번 타구의 [상승] 단계: 타이탄 [어퍼 스윙](정타) 1 · 그래비티 필살기 [골프 스윙](낮은 공 정타) 2
function liftN(gold,lo,nx,x){let n=0;const s=[];if(gold&&x==='titan'){n++;s.push('특성 [어퍼 스윙] 정타')}if(gold&&lo&&nx.gravity){n+=2;s.push('필살기 [골프 스윙] 낮은 공 정타')}return{n,src:s.join(' · ')}}
const TRS=['G','N','F'];
function resolve(a){
  const P=PITCHES[G.pend.pk],{r,c}=G.pend,b=G.bs,z=inZ(r,c),A=G.bsa,x=pX(batKey()),h1=b.hand.length;
  const ck=b.hand.splice(a.ci,1)[0];b.disc.push(ck);
  const pd=G.pend,R={s0:[...G.score],a,ck,pk:pd.pk,z,steps:[],psp:pd.sp,bsp:pd.bsp||null,bspShown:pd.bspShown,pre:{outs:G.outs,score:[...G.score],bases:[...G.bases],balls:G.balls,strikes:G.strikes,nolead:G.nolead}},firstPitch=!G.log.length;let call;
  if(pd.sp){G.mo[pt()]-=MO_NEED;R.steps.push(`투수 필살기 · ${SP[pd.sp].n}: ${SP[pd.sp].d}`)}
  const T=(n,d)=>R.steps.push(`특성 [${n}] ${d}`),S=(n,d)=>R.steps.push(`필살기 [${n}] ${d}`);
  // '다음 스윙' 필살기는 스윙하면 소모(G.nx: 이번 공의 것, 수비·주루 판정에서도 씀)
  const nx={};for(const k of NEXT_SW)nx[k]=A[k];G.nx=nx;if(a.type!=='take')for(const k of NEXT_SW)A[k]=0;
  // 수 읽기·패 엿보기: 이번 공으로 던진 카드는 공개 목록에서 지우고, 남은 카드는 '이번 공 전부터 공개'로
  revDrop(pd.pk);if(G.rev)for(const e of G.rev)e.pre=1;
  const hb=c===(pd.hbC!=null?pd.hbC:hbpC())&&!z;R.side=pd.side||null;
  if(a.zan)S('잔상','실제 공을 보고 반대 타석으로 → 카드 모양과 스윙 위치가 좌우로 뒤집힘');
  if(a.type==='take'){call=hb?'H':z?'S':'B';const keep=z&&cX(batKey())==='drill';G.skip=z?1:0;R.steps.push(`기다리기 → 공이 ${z?'스트라이크 존':hb?'몸쪽 끝 줄':'볼 존'}에 도착`);
    R.steps.push(hb?'몸쪽 끝 줄 공을 기다림 → 몸에 맞는 공, 1루로 출루':!z?'볼을 골라냄 · 버린 카드만큼 다음 공에 새로 뽑음':'볼을 노렸지만 스트라이크 · 버린 카드는 채우지 못함 (다음 공에 안 뽑음)');
    if(keep){refill(1);R.steps.push('[드릴] 공통 특성 · 스트라이크를 기다림 → [보충] 다음 공에 1장 더 뽑음')}}
  else if(nx.hermes){
    // 기습 번트: 공이 가장 바깥 줄(맨 위·아래 줄, 맨 왼쪽·오른쪽 줄)이면 실패
    if(r===0||r===N-1||c===0||c===N-1){call='S';G.skip=1;S('기습 번트','공이 가장 바깥 줄 → 번트 실패, 스트라이크')}
    else{call='X';R.inplay={bunt:1};R.tr='G';S('기습 번트','성공 → 모든 주자가 한 베이스 출루')}
  }
  else{
    const cv=cover(ck,a.r,a.c,r,c,nx.needle), tn=tunnel(G.pend);R.pin=!!nx.needle;
    R.steps.push(`위치: ${cv==='D'?'진한 칸 → 정타':cv==='L'?'연한 칸 → 빗맞음':'카드의 어느 칸에도 맞지 않음'}${nx.needle&&cv?' (필살기 [핀포인트] 진한 칸 상하좌우도 진한 칸)':''}`);
    if(cv)R.steps.push(`구속 변화: ${tn.t}`);
    // 결과 사다리: 보정 합계 st([강화] +1, [약화] −1씩)만큼 칸을 오르내림
    //  정타:   +1↑ 완벽한 타구 · 0 좋은 타구 · −1↓ 약한 타구
    //  빗맞음: +1↑ 빗맞은 타구 · 0↓ 파울([약화]와 관계없이). 위닝샷·스핀 [회전력]만 예외로 헛스윙(wh).  도금이면 빗맞음도 정타 사다리를 따름
    let st=cv?tn.m:0,gold=cv==='D';const shaken=cv&&tn.m<0;R.cv=cv;R.sh=shaken;
    const lo=r>=4,hi=r<=2,first=!G.log.length;
    // [도금](빗맞음 → 정타처럼): 특성
    if(cv==='L'){
      if(lo&&x==='hawk'){gold=true;T('기술적 타격','낮은 공 빗맞음 → [도금]')}
      if(G.strikes===2&&x==='clark'){gold=true;T('인내심','2스트라이크 빗맞음 → [도금]')}
      if(hi&&x==='scope'){gold=true;T('하이볼 히터','높은 공 빗맞음 → [도금]')}
      if(!z&&x==='jackal'){gold=true;T('배드볼 히터','볼 존 공 빗맞음 → [도금]')}
      if(first&&x==='zero'){gold=true;T('초구 공략','타석 첫 공 빗맞음 → [도금]')}
      if(pd.stg>=1&&x==='spectre'){gold=true;T('지친 공 노리기',`투수 ${STG[pd.stg]} · 빗맞음 → [도금]`)}
    }
    // [강화]·[약화] (구속 변화는 위 tunnel)
    const K=(v,src)=>{st+=v;R.steps.push(`${v>0?`[강화${v>1?' '+v:''}]`:`[약화${v<-1?' '+(-v):''}]`} ${src}`)};
    if(cv){
      if(pd.pow)K(-pd.pow,`구위${pd.sp==='win'?' (투수 필살기 위닝샷)':''}${pd.mis==='slow'?' (투수 미션 완급 조절)':''}`);
      if(A.julio)K(1,'필살기 [풀스윙]');
      if(x==='typhoon')K(1,'특성 [풀스윙 체질]');
      if(G.linkOn&&!G.swung)K(1,'특성 [연결] 직전 타자 안타 · 이번 타석 첫 스윙');
      if(A.jackal&&!z)K(1,'필살기 [아무 공이나] 볼 존 공');
      if(gold&&x==='needle'&&CARDS[ck].p.join('').split('D').length===2)K(1,'특성 [바늘구멍] 진한 칸 1개 카드로 정타');
      if(gold&&x==='silk'&&P.t===2)K(1,'특성 [체인지업 킬러] 중간 구속 공 정타');
      // 투수 특성·필살기
      if(ptX()==='bolt'&&cv==='D'&&pd.stg===0&&P.t===1&&r<=2)K(-1,'투수 특성 [묵직한 공] 체력 정상 · 높은 빠른 공 정타');
      if(pd.sp==='trio')K(-1,'투수 필살기 [완벽한 배합]');
      if(G.psa&&G.psa.bolt)K(-1,'투수 필살기 [전력투구]');
      if(gold&&x==='core'&&st===-1){st=0;T('정타 집중','정타 보정 합계 −1 → 0으로 봄')}
    }
    if(cv==='L'&&A.dom){A.domN=(A.domN||0)+1;S('커트, 커트!',`빗맞음 ${A.domN}/${DOM_WIN}`)}
    const dc=c-a.c,sg=v=>v>0?`+${v}`:v<0?`−${-v}`:'0';
    if(cv)R.steps.push(`보정 합계 ${sg(st)} (${gold?'정타':'빗맞음'} 기준)`);
    // 결과: q(4·3·2) = 정타 사다리의 타구, 'B' = 빗맞은 타구, 'F' 파울, 'S' 헛스윙
    // wh: 빗맞으면 파울 대신 헛스윙이 되는 공 — 위닝샷, 스핀 [회전력](2스트라이크 · 움직임 2칸 구종)
    const wh=!cv||gold?null:pd.sp==='win'?'투수 필살기 [위닝샷]':ptX()==='spin'&&G.strikes===2&&bigMv(pd.pk)?'투수 특성 [회전력] 2스트라이크 · 크게 휘는 공':null;
    let res=!cv?'S':gold?(st>=1?4:st===0?3:2):wh?'S':st>=1?'B':'F';
    if(wh)R.steps.push(`${wh} · 빗맞음 → 헛스윙`);
    if(cv&&!gold&&x==='typhoon'){res='S';T('풀스윙 체질','빗맞음 → 헛스윙')}
    // 보정과 관계없이 완벽한 타구 / 좋은 타구(필살기)
    if(gold&&hi&&nx.scope){res=4;S('정점 타격','높은 공 정타 → 완벽한 타구')}
    else if(gold&&nx.volcano){res=4;S('점화','정타 → 완벽한 타구')}
    else if(gold&&A.spectre){res=4;S('마무리','정타 → 완벽한 타구')}
    else if(cv&&nx.core&&res!==4){res=3;S('풀 컨택','맞힘 → 좋은 타구')}
    // 반드시 홈런(필살기): 흔들림·구위와 관계없이
    const hr=gold&&A.leon?'클러치':gold&&nx.maxim?'홈런 스윙':cv&&nx.val&&P.t===3?'받아치기':gold&&A.deadeye?'만루 홈런':gold&&A.crusher&&P.t===1?'스피드 역이용':gold&&nx.storm?'동점포':gold&&A.typhoon?'올 오어 낫싱':null;
    if(hr){call='X';R.inplay={hr:1};R.tr='F';S(hr,hr==='받아치기'?'느린 공 적중 → 홈런!':hr==='스피드 역이용'?'빠른 공 정타 → 홈런!':'정타 → 홈런!')}
    // 올 오어 낫싱(타이푼): 정타가 아닌 스윙은 그 자리에서 삼진
    else if(A.typhoon){call='S';G.skip=1;G.strikes=2;S('올 오어 낫싱','정타가 아님 → 그 자리에서 삼진')}
    else if(cv==='D'&&x==='dom'){call='F';T('끈질김','정타여도 파울')}
    else if(res==='S'){
      if(A.clark&&!A.clarkUsed){A.clarkUsed=1;call=z?'F':'B';S('선구안',`헛스윙을 ${z?'파울':'볼'}로 바꿈`)}
      else if(x==='julio'){call='S';G.skip=1;refill(1);R.steps.push(`헛스윙 · 다음 공에 카드를 뽑지 않음`);T('거포','헛스윙 → [보충] 다음 공에 1장 더 뽑음')}
      else{call='S';G.skip=1;R.steps.push(`헛스윙 · 다음 공에 카드를 뽑지 않음`)}}
    else if(res==='F'){call='F';R.steps.push('빗맞음 → 파울')}
    else{
      // [상승] n: 타구 높이를 n단계 올림(땅볼 → 라인드라이브 → 뜬공)
      const fallG=ptX()==='fall'&&pd.e.up>=2&&r<4,tr0=TRS[Math.max(0,TRS.indexOf(r>=4?'G':r<=2?'F':'N')-(fallG?1:0))],up=liftN(gold,lo,nx,x),tr=TRS[Math.min(2,TRS.indexOf(tr0)+up.n)],dir=dc<0?'당겨친':dc>0?'밀어친':'중견수 방향',bl=res==='B';
      if(fallG)R.steps.push(`투수 특성 [낙차] 크게 떨어지는 공 · 타구 높이 한 단계 아래(${TRJ[tr0]})`);
      if(up.n)R.steps.push(`[상승${up.n>1?' '+up.n:''}] ${up.src}${tr!==tr0?` · ${TRJ[tr0]} → ${TRJ[tr]}`:' · 이미 뜬공'}`);
      let e=pickCell(bl?BLOOP[tr]:TABLE[res][tr]);
      R.steps.push(`${bl?'빗맞은 타구':res>=4?'완벽한 타구':res===3?'좋은 타구':'약한 타구'} · ${height(r)} 공 → ${bl?(tr==='G'?'느리게 튀는 땅볼':'내야를 살짝 넘는 짧은 뜬공'):`${TRJ[tr]} · ${cellTxt(e)}`}`);
      // 파워(거리) 보정: [강타] n = 거리 +n칸
      if(!e.hr&&!e.iff){let pw=0;const W=(n,src)=>{pw+=n;R.steps.push(`[강타${n>1?' '+n:''}] ${src} (거리 +${n})`)};
        if(gold&&cX(batKey())==='cannon')W(1,'[캐논] 공통 특성 · 정타');
        if((G.bases[1]||G.bases[2])&&x==='leon')W(1,'특성 [해결사] 득점권');
        if(gold&&x==='maxim'&&!G.swung)W(2,'특성 [한방] 타석 첫 스윙 정타');
        if(A.titan)W(2,'필살기 [문샷]');
        if(res===4&&x==='volcano')W(2,'특성 [폭발력] 완벽한 타구');
        if(fullB()&&x==='deadeye')W(2,'특성 [그랜드 슬래머] 만루');
        if(gold&&lo&&x==='gravity')W(1,'특성 [로우볼 파워] 낮은 공 정타');
        if(gold&&lo&&nx.gravity)W(1,'필살기 [골프 스윙] 낮은 공 정타');
        if(G.revHot)W(1,'특성 [불붙은 방망이] 직전 타석 안타');
        if(gold&&P.t===1&&x==='crusher')W(1,'특성 [빠른 공 킬러] 빠른 공 정타');
        if(losing()&&x==='storm')W(1,'특성 [역전 본능] 지고 있음');
        if(pw){if(e.d+pw>FS){e={hr:1};R.steps.push('파워 보정으로 타구가 담장을 넘어감 → 홈런!')}else e={...e,d:e.d+pw}}}
      // 빗맞은 타구는 높이와 관계없이 땅볼이 아니면 뜬공(잡히면 플라이 아웃)
      call='X';R.inplay=e;R.tr=e.hr?'F':bl&&tr!=='G'?'F':tr;
      if(nx.cheetah&&!e.hr)S('한 베이스 더','타자 주자 [질주 2]');
      if(A.blaze&&!e.hr)S('연쇄 질주','타구가 바로 잡히지 않으면 모든 주자 [질주 2]');
    }
  }
  R.call=call;if(a.type!=='take')G.swung=1;
  // 집중력(노아): 주자가 있을 때 볼을 골라내면 [압박] (볼넷 포함)
  if(a.type==='take'&&call==='B'&&x==='noah'&&R.pre.bases.some(Boolean)){press(1);T('집중력','주자가 있을 때 볼을 골라냄 → [압박] 투수 체력 −1')}
  {const s=shownOf(G.pend),pv=G.prev;G.tun=pv&&pv.pk!==G.pend.pk&&pv.s.r===s.r&&pv.s.c===s.c?(G.tun||0)+1:0}
  G.prev={pk:G.pend.pk,s:shownOf(G.pend),r:G.pend.r};
  const before=G.score[bt()],o0=G.outs;applyCall(call,R);
  // 파울(체인): [파울 커트] 2스트라이크 파울 → 다음 공 [간파] · [지치게 하기] 파울마다 [압박], 기세 +1
  if(call==='F'&&x==='chain'&&R.pre.strikes===2){G.kanpaNext=(G.kanpaNext||0)+1;T('파울 커트','2스트라이크 파울 → 다음 공에 [간파]')}
  if(call==='F'&&A.chain){press(1);S('지치게 하기','파울 → [압박] 투수 체력 −1');gain(bt(),1,'[지치게 하기]',R)}
  // 특급 작전(호크): 스윙했는데 인플레이도 아웃도 아니고 타석이 이어지면 모든 주자 도루
  if(nx.hawk&&a.type!=='take'&&call!=='X'&&!R.end&&G.bases.some(Boolean)){const b=G.bases;if(b[2])G.score[bt()]++;G.bases=[0,b[0],b[1]];R.steps.push(`필살기 [특급 작전] 모든 주자 도루 성공${b[2]?' · 3루 주자 홈스틸':''}`)}
  // 딜레이드 스틸(고스트 필살기): 이번 공이 볼이면(볼넷 제외) 고스트와 앞선 주자가 한 베이스씩(3루 주자는 득점)
  if(pd.dstl&&call==='B'&&!R.end){const gi=G.bases.indexOf(pd.dstl);if(gi>=0){const b=G.bases;let n=0;for(let i=2;i>=gi;i--)if(b[i]){if(i===2){G.score[bt()]++;n++}else b[i+1]=b[i];b[i]=0}
    S('딜레이드 스틸',`볼 → 고스트와 앞선 주자 한 베이스씩${n?' · 3루 주자 득점':''}`)}}
  // [도루]: 인플레이·파울·볼넷이 아닌 공이면 앞선 주자부터. 포수는 가장 앞선 주자에게만 던지고(판정), 뒤따른 주자는 송구 없이 세이프
  //  앞 베이스 주자가 뛰지 않으면 막혀서 못 뜀. 3루 주자는 홈스틸(세이프면 득점)
  if((call==='B'||call==='S')&&R.end!=='볼넷'&&G.outs<3){const who=stealers();let thrown=0;for(const i of [2,1,0]){if(G.outs>=3)break;const k=G.bases[i];if(!k||!who.includes(k)||(i<2&&G.bases[i+1]))continue;
    if(thrown){G.bases[i]=0;G.bases[i+1]=k;R.steps.push(`[도루] ${BN[i+1]} 주자 → ${BN[i+2]} 세이프 (송구 없음)`);continue}
    thrown=1;const s=doSteal(i,pd.pk);R.steps.push(`[도루] ${BN[i+1]} 주자 → ${s.b===4?'홈스틸':BN[s.b]} ${s.close?'클로스 플레이 ':''}${s.safe?(s.b===4?'세이프 · 득점':'세이프'):'아웃'}`);
    if(s.close&&pX(s.k)==='pulse')gain(bt(),2,'[허슬]',R);
    if(!s.safe&&G.outs>=3&&!R.end){R.end='도루 실패';R.csEnd=1}}}
  // 한 수 위(노아): 볼을 골라내면(볼넷 제외) 폭투 → 3루 주자는 그대로, 나머지는 빈 베이스로 한 칸씩
  if(A.noah&&a.type==='take'&&call==='B'&&!R.end&&G.bases.some(Boolean)){const b=G.bases;let m=0;if(b[1]&&!b[2]){b[2]=b[1];b[1]=0;m=1}if(b[0]&&!b[1]){b[1]=b[0];b[0]=0;m=1}S('한 수 위',`폭투 → ${m?'주자 진루':'진루할 빈 베이스 없음'}`)}
  // 커트, 커트!(도미니크): 연한 칸 10번이면 투수가 쓰러지고 즉시 승리
  if(A.dom&&A.domN>=DOM_WIN&&G.win==null){G.win=bt();R.end='투수가 쓰러짐 · 즉시 승리';R.steps.push(`필살기 [커트, 커트!] 빗맞음 ${DOM_WIN}번 → 투수가 쓰러졌다!`)}
  // 공격 팀이 끝내기 점수를 내면(도루 등) 타석이 이어지던 공이라도 경기 종료
  if(!R.end&&G.half===1&&G.inning>=G.inn&&G.score[1]>G.score[0])R.end='끝내기';
  R.runs=G.score[bt()]-before;
  gain(pt(),G.outs-o0,'아웃',R);
  const onB=R.end&&!R.csEnd&&(R.end==='볼넷'||!(R.end.includes('아웃')||R.end==='삼진'));
  if(onB){gain(bt(),1,'출루',R);
    // 달아오름(블레이즈): 출루할 때 기세 +1 더(경기당 3번)
    const bk=batKey()+':blaze';if(x==='blaze'&&(G.trc[bk]||0)<3&&G.mo[bt()]<MO_MAX){G.trc[bk]=(G.trc[bk]||0)+1;gain(bt(),1,`[달아오름] ${G.trc[bk]}/3`,R)}}
  // 볼넷(아틀라스): [밀어내기 압박] [압박 2] · [끈질긴 승부] [압박 3], 기세 +2
  if(R.end==='볼넷'&&x==='atlas'){press(2);T('밀어내기 압박','볼넷 → [압박 2] 투수 체력 −2')}
  if(R.end==='볼넷'&&A.atlas){press(3);S('끈질긴 승부','볼넷 → [압박 3] 투수 체력 −3');gain(bt(),2,'[끈질긴 승부]',R)}
  // 재장전(리볼버): 이번 타석에 안타 → 기세 +15
  if(A.revolver&&isHit(R.end))gain(bt(),15,'[재장전]',R);
  // 미션 판정(결과 시점)
  const M=G.mis,t=pt();
  if(M&&M.pick&&!M.done){
    if(M.pick==='first'&&firstPitch&&(call==='S'||call==='F')){M.done=true;pd.mis='first';G.sta[t]=Math.min(STA_MAX,G.sta[t]+2)}
    if(M.pick==='k3'&&R.end==='삼진'&&G.log.length<4){M.done=true;pd.mis='k3';G.sta[t]=Math.min(STA_MAX,G.sta[t]+2);gain(t,2,'미션',R)}
  }
  if(pd.mis){if(pd.mis==='tunnel')gain(t,3,'미션',R);if(pd.mis==='k3'&&pd.sp==='trio')gain(t,2,'미션',R);R.mis=pd.mis;(R.mo=R.mo||[]).unshift(`${TEAM[t]} 미션 달성: ${MISSIONS[pd.mis].n} → ${MISSIONS[pd.mis].rw}`);
    // 트리오 [3구종 장인]: 3구종 덱이면 미션 달성마다 기세 +2 더
    if(pcX(t)==='trio'&&G.pit[t].length===3)gain(t,2,'[3구종 장인]',R)}
  G.log.push({pk:R.pk,r,c,txt:R.inplay?R.end:call==='S'?(a.type==='take'?'루킹 스트라이크':'헛스윙'):call==='B'?'볼':call==='H'?'몸에 맞는 공':'파울'});
  recAB({pk:R.pk,r,c,a:a.type,cv:R.cv||null,sh:!!R.sh,bunt:!!(nx.hermes&&a.type!=='take'),call,end:R.end||null,runs:R.runs,sp:[pd.sp?SP[pd.sp].n:null,R.bsp&&PLAYERS[R.bsp]?PLAYERS[R.bsp].sp:null].filter(Boolean)});
  G.res=R;G.phase='result';render();
}
function applyCall(call,R){
  let end=null;
  if(call==='B'){if(++G.balls===4){end='볼넷';walk()}}
  else if(call==='H'){end='몸에 맞는 공';walk()}
  else if(call==='S'){if(++G.strikes===3){end='삼진';G.outs++}}
  else if(call==='F'){if(G.strikes<2)G.strikes++;}
  else{
    const e=R.inplay;
    // 하드 히트(하인리히 필살기): 뜬공·직선타
    const hard=!!(G.bsa&&G.bsa.hein);
    if(e.bunt){end='기습 번트 안타';
      // 번개처럼이 함께 켜져 있으면 플래시와 그 앞 주자는 홈까지
      const fi=G.bsa&&G.bsa.flash?G.bases.findIndex(k=>pX(k)==='flash'):-1;
      if(fi>=0){for(let i=fi;i<3;i++)if(G.bases[i]){G.bases[i]=0;G.score[bt()]++}R.steps.push('필살기 [번개처럼] 플래시가 홈까지 달림')}
      adv(1)}
    else if(e.hr){end='홈런';adv(4)}
    else if(e.iff&&!hard){end='내야 플라이 아웃';G.outs++}
    else{
      // 하드 히트(하인리히): 내야 플라이도 짧은 타구로 굴러감, 뜬공은 잡히지 않음
      if(e.iff)e={d:3,t:3};
      const fd=defend(e.d,e.t,R.tr!=='G',hard), F=FIELD[fd.who][0], dn=zoneOf(fd.land);
      const ev=[`t0 · ${e.d}칸, ${e.t}틱 ${TRJ[R.tr]} → ${dn} (${fd.land.join(',')})에 낙구`];
      R.def={fd,b0:[...G.bases],tr:R.tr,o0:G.outs,s0:[...G.score],k0:[G.balls,G.strikes]};
      if(fd.caught){G.outs++;end=`${F} ${R.tr==='N'?'직선타':'플라이'} 아웃`;ev.push(`t${fd.t} · ${F}가 떨어지기 전에 잡아 아웃`)}
      else{
        ev.push(e.t?`t${e.t} · 바로 잡을 수 있는 수비수 없음`:'t0 · 곧바로 땅에 닿아 굴러감');
        if(fd.t>e.t)ev.push(`t${fd.t} · ${F}가 (${fd.pos.join(',')})까지 따라가 포구`);else ev.push(`t${fd.t} · ${F}가 바로 포구`);
        if(hard&&fd.t===e.t&&fd.fly)ev.push('필살기 [하드 히트] 잡을 수 있던 공을 놓침');
        if(fd.pick||fd.wall)ev.push(`t${fd.t}~t${fd.tt} · ${fd.wall?'펜스에 맞고 튄 공을 쫓아가 잡음':'굴러가는 공을 주워'} 송구 준비 (+${fd.pick+fd.wall}틱)`);
      }
      if(!fd.caught||(G.outs<3&&G.bases.some(Boolean))){
        const pl=runPlay(fd,fd.caught);R.def.pl=pl;
        for(const th of pl.throws){const nm=FIELD[th.who][0];ev.push(th.self?`t${th.ft} · ${nm}가 공을 들고 직접 ${BN[th.b%4]}로 → t${th.at}에 도착`:`t${th.ft} · ${nm}가 ${BN[th.b%4]}로 송구${th.cov&&th.cov.k!==BASE_MAN[th.b%4]?` (${FIELD[th.cov.k][0]} 커버)`:''} → t${th.at}에 도착`)}
        const nb=[0,0,0],cl=x=>pl.closes.find(c=>c.x===x&&!c.near);
        for(const x of pl.rs){
          const who=x.bat?'타자':`${BN[x.cur]} 주자`,c=cl(x);
          if(x.tag&&x.fin>x.cur)ev.push(`${who} 태그업 → ${BN[x.fin%4]}로`);
          if(c)ev.push(`${who} ${BN[c.base%4]}에 t${c.T} 공과 동시 도착 → 클로스 플레이 ${c.safe?'세이프!':'아웃'}`);
          if(x.out){if(!c)ev.push(`${who} ${BN[x.fin%4]}에 t${x.arr} 도착 예정 → 공이 t${x.outT}에 먼저 도착해 아웃`)}
          else if(x.fin===4)ev.push(`${who} t${x.arr} 홈인${x.dash?' (필살기 [번개처럼])':''}`);
          else{nb[x.fin-1]=x.k||1;if(x.fin>x.cur)ev.push(`${who} ${BN[x.fin]} 세이프 (t${x.arr})`)}
        }
        if(pl.jump)ev.push('[도루] 투구와 함께 스타트를 끊은 주자가 먼저 출발');
        if(pl.safeBat)ev.push('필살기 [내야 안타] 땅볼 → 타자 1루 세이프');
        if(pl.link)ev.push('필살기 [이어 치기] 1루 주자가 3루까지');
        if(pl.comet)ev.push('필살기 [끝까지 달려] 코멧이 홈까지 달림');
        // 허슬(펄스): 클로스 플레이를 하면(세이프·아웃 모두) 기세 +2
        for(const c of pl.closes)if(!c.near&&pX(c.x.k)==='pulse')gain(bt(),2,'[허슬]',R);
        G.outs+=pl.outs.length;
        let sc=pl.rs.filter(x=>!x.out&&x.fin===4);
        if(G.outs>=3&&sc.length){
          // 3아웃이 태그 아웃(끝까지 달려)이면 그보다 먼저 들어온 득점은 인정
          const lo=pl.outs[pl.outs.length-1];
          if(!fd.caught&&lo&&lo.tag){const ok=sc.filter(x=>x.arr<lo.T);if(ok.length<sc.length)ev.push('3아웃보다 늦게 들어온 득점은 인정 안 됨');sc=ok}
          else if(!fd.caught){ev.push('포스 아웃으로 3아웃 → 득점 인정 안 됨');sc=[]}
          else{const T=pl.outs.length?pl.outs[pl.outs.length-1].T:fd.t,ok=sc.filter(x=>x.arr<T);if(ok.length<sc.length)ev.push('3아웃보다 늦게 들어온 득점은 인정 안 됨');sc=ok}
        }
        const runs=sc.length;G.bases=nb;G.score[bt()]+=runs;
        if(fd.caught){
          if(pl.outs.length)end=`${F} ${R.tr==='N'?'직선타':'플라이'} · 태그업 아웃, 더블 플레이`;
          else if(runs)end=`${F} 희생 플라이`;
          else if(pl.rs.some(x=>x.fin>x.cur))end+=' · 태그업 진루';
        }else{
          const b=pl.bat,o=pl.outs;
          if(o.length===2)end='병살타';
          else if(b.out)end=`${F} ${R.tr==='G'?'땅볼':'타구'} 아웃`;
          else if(o.length)end=`야수 선택 (${BN[o[0].x.cur]} 주자 아웃)`;
          else{const c=cl(b);end=c&&c.safe&&b.fin===1?'내야 안타':`${dn} ${[,'안타','2루타','3루타','그라운드 홈런'][b.fin]}`}
        }
      }
      R.def.ev=ev;R.def.three=G.outs>=3;R.def.fin=R.def.three&&G.inning>=G.inn&&(G.half===1?G.score[0]!==G.score[1]||G.inning>=lastInn():G.score[1]>G.score[0]);
    }
  }
  R.end=end;
}
// 베이스에는 주자의 선수 키(타순이 비면 1)를 둔다: 주자 특성(플래시·헤르메스)에 씀
function adv(n){const b=G.bases,nb=[0,0,0];let runs=0;for(let i=2;i>=0;i--)if(b[i]){if(i+n>=3)runs++;else nb[i+n]=b[i]}if(n>=4)runs++;else nb[n-1]=batKey()||1;G.bases=nb;G.score[bt()]+=runs}
function walk(){const b=G.bases;if(b[0]){if(b[1]){if(b[2])G.score[bt()]++;b[2]=b[1]}b[1]=b[0]}b[0]=batKey()||1}
function next(){
  G.msg='';const R=G.res;
  // 견제사·도루 실패로 3아웃(타석이 끝나지 않음): 타석의 타자는 그대로 다음 이닝 선두(타석 수·체력 회복 없음)
  if(R.pick||R.csEnd){inningCut(finNow()?'end':'half');return endHalf()}
  if(!R.end)return beginPitch();
  // 안타 기록: 연결(링크)은 같은 이닝 직전 타자, 불붙은 방망이(리볼버)는 그 선수의 직전 타석
  {const h=isHit(R.end);G.lastHit=h;(G.phit=G.phit||{})[batKey()]=h}
  // 이닝(또는 경기)이 끝나는 순간에 공수 교대 / 경기 종료 연출
  if(G.outs>=3||finNow())inningCut(finNow()?'end':'half');
  if(G.win!=null)return gameOver();
  G.li[bt()]++;G.paHalf++;{const k=Math.max(0,Math.min(3,G.outs-(G.o0||0)));G.sta[pt()]=Math.min(STA_MAX,G.sta[pt()]+OUT_REC[k]+(k&&G.risp0&&ptX()==='anchor'?2:0))} // 앵커 [위기관리]: 득점권에서 시작한 타석을 아웃으로 끝내면 +2 더
  if(G.half===1&&G.inning>=G.inn&&G.score[1]>G.score[0])return gameOver();
  if(G.outs>=3)return endHalf();
  startAB();
}
function endHalf(){
  G.paHalf=0;G.lastHit=false;
  G.outs=0;G.bases=[0,0,0];
  if(G.half===0){if(G.inning>=G.inn&&G.score[1]>G.score[0])return gameOver();G.half=1}
  else{if(G.inning>=G.inn&&(G.score[0]!==G.score[1]||G.inning>=lastInn()))return gameOver();G.inning++;G.half=0} // 동점이면 연장(최대 lastInn까지)
  {const t=pt();G.visit[t]=1;initP(t);G.msg='3아웃, 공수 교대'}startAB();
}
function gameOver(){G.over=true;G.phase='over';render()}

