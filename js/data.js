// 데이터: 구종·투수 템플릿·미션·스윙 카드·추천 덱·타구 판정표
const PITCHES={
  FF:{n:'포심',ab:'포심',t:1,up:0,arm:0}, SI:{n:'투심',ab:'투심',t:1,up:1,arm:-1},
  FC:{n:'커터',ab:'커터',t:1,up:0,arm:1}, SL:{n:'슬라이더',ab:'슬라',t:2,up:1,arm:2},
  FS:{n:'스플리터',ab:'스플',t:2,up:2,arm:0}, CH:{n:'체인지업',ab:'체인',t:2,up:1,arm:-1},
  CU:{n:'커브',ab:'커브',t:3,up:2,arm:1}, SW:{n:'스위퍼',ab:'스위',t:2,up:0,arm:2},
  KC:{n:'너클커브',ab:'너클',t:3,up:2,arm:0}, SV:{n:'슬러브',ab:'슬러',t:3,up:1,arm:2},
  SC:{n:'스크루볼',ab:'스크',t:3,up:1,arm:-2}, CC:{n:'서클체인지업',ab:'서클',t:2,up:1,arm:-2}};
const SPD=['','빠름','중간','느림'];
// 추천 구종 덱. pk: 어울리는 투수 카드(js/team.js PCARDS) — AI 팀은 이 짝으로 나옴
const PITCHERS=[{n:'파이어볼러',p:['FF','FC','SL','FS'],c:[4,2,2,2],pk:'q06'},{n:'기교파',p:['SI','CH','CU','SW'],c:[3,3,2,2],pk:'q07'},{n:'싱커볼러',p:['SI','CC','SV','KC'],c:[4,2,2,2],pk:'q08'},{n:'느림의 미학',p:['FF','CH','CU','SC'],c:[2,3,3,2],pk:'q01'},
  {n:'정통파 3구종',p:['FF','SL','CH'],c:[4,3,3],pk:'q03'},{n:'스플리터 에이스',p:['FF','FS','KC'],c:[3,4,3],pk:'q05'},{n:'땅볼 유도 3구종',p:['SI','CH','SW'],c:[4,3,3],pk:'q04'},{n:'회전파',p:['SL','SW','CU','SC'],c:[3,3,2,2],pk:'q02'}];
// 구종은 3개 또는 4개
const NMIN=3,NPIT=4;
const evenPD=pit=>Object.fromEntries(pit.map((k,i)=>[k,Math.floor(10/pit.length)+(i<10%pit.length?1:0)]));
// 투수 구종 덱: 고른 3~4구종으로 10장, 구종당 1~4장
const PDECK_N=10,PMIN=1,PMAX=4;
const presetPD=P=>Object.fromEntries(P.p.map((k,i)=>[k,P.c[i]]));
const pdOk=(pit,pd)=>pd&&pit.length>=NMIN&&pit.length<=NPIT&&pit.every(k=>pd[k]>=PMIN&&pd[k]<=PMAX)&&Object.keys(pd).every(k=>pit.includes(k))&&pit.reduce((a,k)=>a+pd[k],0)===PDECK_N;
// 볼배합 미션: 타석마다 2장 중 1장을 공개적으로 고름. 달성하면 보상
const MISSIONS={
  slow:{n:'완급 조절',d:'빠른 공 바로 다음에 느린 공',rw:'그 느린 공에 타자 [약화]'},
  hilo:{n:'하이-로우',d:'높은 공(위 3줄) 다음에 낮은 공(아래 3줄)',rw:'체력 +2'},
  tunnel:{n:'같은 터널',d:'같은 칸에서 보이는 다른 구종 3연속',rw:'기세 +3'},
  first:{n:'초구 스트라이크',d:'타석 첫 공이 스트라이크(존 통과·헛스윙·파울)',rw:'체력 +2'},
  k3:{n:'빠른 승부',d:'4구 안에 삼진',rw:'체력 +2, 기세 +2'}};
const CARDS={
  PW:{n:'한방',c:4,p:['.D.','.D.','...']},
  LV:{n:'레벨 스윙',c:5,p:['...','DD.','...']},
  CT:{n:'정조준',c:3,p:['...','LDL','...']},
  I:{n:'I 스윙',c:3,p:['.L.','.D.','.L.']},
  Z:{n:'S 스윙',c:5,p:['.DL','LD.','...']},
  ZD:{n:'S 블라스트',c:3,p:['..D','LL.','...']},
  SEV:{n:'훅 스윙',c:3,p:['L..','.D.','.L.']},
  Y:{n:'Y 스윙',c:4,p:['L.L','.D.','.L.']},
  DN:{n:'다운 스윙',c:2,p:['...','.D.','..L']},
  CK:{n:'끊어치기',c:2,p:['...','LD.','...']},
  DR:{n:'찍어치기',c:2,p:['...','.D.','.L.']},
  CUT:{n:'커트',c:3,p:['LLL','LLL','...']},
  FCUT:{n:'풀 커트',c:4,p:['LLL','LLL','LLL']},
  // 덱에 넣을 수 없음: 타석 중 덱이 바닥나면 이 카드만 받는다
  DOT:{n:'안간힘',c:0,tmp:1,p:['...','.D.','...']}};
const BUILD_CARDS=Object.keys(CARDS).filter(k=>!CARDS[k].tmp);
// 좌우 대칭 카드 통합(예전 카드 → 남은 카드). 카드 모양은 우타자 기준이고, 좌타자는 좌우가 뒤집혀 쓰인다
const MERGE={S:'Z',SD:'ZD',LAM:'SEV',UP:'DN'};
const mergeDeck=d=>{const o={};for(const[k0,n]of Object.entries(d||{})){const k=MERGE[k0]||k0;if(CARDS[k])o[k]=Math.min(3,(o[k]||0)+n)}return o};
const BATTERS={
  slug:{n:'거포',d:{PW:3,ZD:2,Z:1,DN:1,CK:1}},
  con:{n:'교타자',d:{CT:2,I:1,SEV:2,Y:1,Z:1,ZD:1}},
  bal:{n:'밸런스',d:{PW:1,Z:1,CT:2,I:1,SEV:1,DR:1,FCUT:1}}};
for(const b of Object.values(BATTERS))b.d=mergeDeck(b.d);
// 스윙 덱: 8장, 비용 합계 27 이하(예전 10장·36에서 줄임: 덱 색깔이 뚜렷하고, 타석이 길면 안간힘을 볼 일이 생김)
const DECK_N=8, DECK_COST=27, MAX_COPY=3;
// 예전 덱(10장 등)을 8장으로: 가장 많이 넣은 카드부터(같으면 비싼 카드부터) 한 장씩 뺌. 비용이 넘치면 그대로 두고 덱 화면에서 고치게 함
const trimDeck=d=>{const o={...d};while(deckN(o)>DECK_N){const k=Object.keys(o).sort((a,b)=>o[b]-o[a]||CARDS[b].c-CARDS[a].c)[0];if(--o[k]<=0)delete o[k]}return o};
const deckN=d=>Object.values(d).reduce((a,b)=>a+b,0), deckC=d=>Object.entries(d).reduce((a,[k,n])=>a+CARDS[k].c*n,0);
// 카드의 연한 칸 두 곳에 동시에 걸칠 수 있는 구종 쌍
function covers(k,rep){
  const L=[];CARDS[k].p.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch==='L')L.push([y,x])}));const out=[];
  for(let i=0;i<rep.length;i++)for(let j=i+1;j<rep.length;j++){
    const a=PITCHES[rep[i]],b=PITCHES[rep[j]],dr=b.up-a.up,dc=b.arm-a.arm;if(!dr&&!dc)continue;
    if(L.some(u=>L.some(v=>v[0]-u[0]===dr&&v[1]-u[1]===dc)))out.push(a.n+'+'+b.n);
  }
  return out;
}
// 바꾸면 규칙 화면 판정표(index.html '판정표')의 안타 가능성 문구도 함께 맞출 것
const TABLE={4:{F:{hr:1},N:{d:10,t:0},G:{d:6,t:0}},3:{F:{d:10,t:4},N:{d:8,t:3},G:{d:4,t:2}},2:{F:{iff:1},N:{d:4,t:3},G:{d:3,t:2}}};
// 표 칸이 배열이면 타구마다 그중 하나(뜬 좋은 타구: 절반은 깊게, 절반은 외야 앞에 뚝 떨어지는 공)
const pickCell=e=>Array.isArray(e)?e[rnd()*e.length|0]:e;
// 빗맞은 타구(빗맞음 + 보정 +1 이상): 높은·가운데 공은 내야 끝에 높이 뜨거나 외야 앞에 낮게 떨어지는 짧은 뜬공, 낮은 공은 느리게 튀는 땅볼.
// 좋은 타구보다 조금 덜 산다(시뮬: 기본 타순 수비 뜬 47%·땅 34% / 역할군 없는 수비 뜬 51%·땅 46%. 좋은 타구는 55%·37% / 55%·52%)
const BLOOP_F=[{d:5,t:3},{d:6,t:1}],BLOOP={F:BLOOP_F,N:BLOOP_F,G:[{d:4,t:1},{d:4,t:2},{d:4,t:3}]};
const cellTxt=e=>Array.isArray(e)?e.map(cellTxt).join(' 또는 '):e.hr?'홈런':e.iff?'내야 플라이 (아웃)':`${e.d>=9?'외야 깊숙이':e.d>=6?'외야':'내야'} · ${e.t===0?'빠르게':e.t>=4?'높이 떠서':'적당히'}`;
