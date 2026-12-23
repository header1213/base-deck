// 선수 카드(타자): 위 이름 띠 · 일러스트(지금은 게임 말 그림) · 아래 한 줄에 좌/우타 문양(왼쪽)과 역할군(오른쪽)
// 크기는 감싸는 칸(.bcw, 컨테이너) 폭에 맞춰 비율대로 커지고 작아짐(1em = 카드 폭의 1/8). 모양은 css/card.css
// 쓰는 곳: 덱 편집 '선수 카드' 목록, 선수 상세 보기
const cardMix=(a,b,p)=>{const h=x=>{const n=parseInt(x.slice(1),16);return[n>>16,n>>8&255,n&255]},A=h(a),B=h(b);return'#'+A.map((v,i)=>Math.round(v*(1-p)+B[i]*p).toString(16).padStart(2,'0')).join('')};
let cardSeq=0;
// 일러스트 자리: 어두운 밤 경기장 톤 배경 + 뒤에 역할군 색 빛 + 배트를 든 말(흰 유니폼, 가슴에 역할군 문양). 배트는 타석 쪽
function cardArt(k){
  const P=PLAYERS[k],rc=RCOL[P.c],id='ca'+(cardSeq++),W=200,H=230,cx=W/2,fy=H*.97,s=H*.66,L=P.bat==='좌'?-1:1,bx=cx+L*s*.12,by=fy-s*.3;
  let rays='';for(let i=0;i<24;i++){const a=i/24*Math.PI*2,b=a+.08,R=W*1.3,y0=H*.42;rays+=`<path d="M${cx},${y0}L${f1(cx+Math.cos(a)*R)},${f1(y0+Math.sin(a)*R)}L${f1(cx+Math.cos(b)*R)},${f1(y0+Math.sin(b)*R)}Z" fill="#fff" opacity=".045"/>`}
  const bat=`<g transform="rotate(${L*32} ${f1(bx)} ${f1(by)})"><rect x="${f1(bx-s*.04)}" y="${f1(by-s*.78)}" width="${f1(s*.08)}" height="${f1(s*.78)}" rx="${f1(s*.04)}" fill="#d9a066" stroke="#0d1626" stroke-width="2.4"/><rect x="${f1(bx-s*.025)}" y="${f1(by-s*.1)}" width="${f1(s*.05)}" height="${f1(s*.14)}" rx="${f1(s*.02)}" fill="#3a2a1a"/></g>`;
  return`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="${id}g" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="${cardMix('#3a4a6b',rc,.12)}"/><stop offset="1" stop-color="#151b29"/></radialGradient><filter id="${id}b"><feGaussianBlur stdDeviation="14"/></filter></defs>
    <rect width="${W}" height="${H}" fill="url(#${id}g)"/>${rays}<ellipse cx="${cx}" cy="${f1(H*.55)}" rx="${f1(W*.38)}" ry="${f1(H*.42)}" fill="${rc}" opacity=".22" filter="url(#${id}b)"/>
    <ellipse cx="${cx}" cy="${f1(fy)}" rx="${f1(s*.45)}" ry="${f1(s*.07)}" fill="#000" opacity=".35"/>${pawn(cx,fy,s,['#eef1f6','#2a3550'],P.c,'chest')}${bat}<circle cx="${f1(bx)}" cy="${f1(by-s*.02)}" r="${f1(s*.05)}" fill="${PSKIN}" stroke="#0d1626" stroke-width="2"/></svg>`;
}
// 좌/우타 문양: 원근으로 본 양옆 타석(바깥쪽이 높음) + 가운데 두께 있는 홈플레이트(뾰족한 쪽이 위 = 투수 쪽에서 본 모습). 타자가 서는 타석을 채움(좌타 = 왼쪽)
function sideMark(side){
  const L=side==='좌',N='#1d2a44',D='#9aa3b5',box=(d,on)=>`<path d="${d}" fill="${on?N:'none'}" stroke="${on?N:D}" stroke-width="${on?1.8:1.6}" stroke-linejoin="round"/>`;
  return`<svg viewBox="0 0 60 25" role="img" aria-label="${side}타">${box('M3,22 L3,3 L21,9.5 L21,22 Z',L)}${box('M57,22 L57,3 L39,9.5 L39,22 Z',!L)}<path d="M23.5,21 V23 H36.5 V21 Z" fill="#c9ced8" stroke="${N}" stroke-width="1.1" stroke-linejoin="round"/><path d="M23.5,21 H36.5 V13.5 L30,7 L23.5,13.5 Z" fill="#fff" stroke="${N}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
}
// o.badge: 왼쪽 위 작은 표시(예: 타순 번호)
function batCard(k,o={}){
  const P=PLAYERS[k];if(!P)return'';const C=CLS[P.c];
  return`<div class="bcard" style="--rc:${RCOL[P.c]}"><div class="bc-art">${cardArt(k)}</div>
    <span class="bc-side" title="${P.bat}타">${sideMark(P.bat)}</span>
    <div class="bc-nm"><b>${P.n}</b></div>
    <span class="bc-race"><svg viewBox="-10 -10 20 20" aria-hidden="true">${roleIcon(P.c,0,0,8.5)}</svg><i>${C.n}</i></span>
    ${o.badge?`<span class="bc-badge">${o.badge}</span>`:''}</div>`;
}
// 카드 뒷면: 카드와 같은 틀, 남색 마름모 무늬 + 안쪽 테두리, 가운데 로고 아이콘(크게)과 글자를 위아래로(수비 배치의 투수 자리, 나중에 카드팩 연출 등)
// 로고 조각: assets/logo-icon.webp, logo-text.webp (assets/logo.png에서 아이콘·글자 부분만 잘라 냄)
const cardBack=()=>`<div class="bcard bback"><span class="bb-in"><img class="bb-ic" src="assets/logo-icon.webp" alt="" draggable="false"><img class="bb-tx" src="assets/logo-text.webp" alt="" draggable="false"></span></div>`;
// ── 투수 카드: 타자 카드와 같은 틀. 일러스트는 공을 든 말(투구손 쪽)과 반대쪽 글러브, 아래 줄 왼쪽은 좌/우투 문양, 오른쪽은 '투수' 띠(남색)
const PCOL='#1d2a44';
function pitArt(k){
  const P=PCARDS[k],id='pa'+(cardSeq++),W=200,H=230,cx=W/2,fy=H*.97,s=H*.66,L=P.hand==='L'?-1:1,glow='#8fa6d1';
  let rays='';for(let i=0;i<24;i++){const a=i/24*Math.PI*2,b=a+.08,R=W*1.3,y0=H*.42;rays+=`<path d="M${cx},${y0}L${f1(cx+Math.cos(a)*R)},${f1(y0+Math.sin(a)*R)}L${f1(cx+Math.cos(b)*R)},${f1(y0+Math.sin(b)*R)}Z" fill="#fff" opacity=".045"/>`}
  // 투구손: 화면에서 투구손 쪽(우투 = 오른쪽) 어깨 위로 공, 반대쪽 허리에 글러브
  const bx=cx+L*s*.27,by=fy-s*.86,gx=cx-L*s*.25,gy=fy-s*.42;
  const AP=`M${f1(cx+L*s*.12)},${f1(fy-s*.5)}Q${f1(cx+L*s*.3)},${f1(fy-s*.62)} ${f1(bx)},${f1(by+s*.04)}`;
  const ball=`<path d="${AP}" fill="none" stroke="#0d1626" stroke-width="${f1(s*.09+4.4)}" stroke-linecap="round"/><path d="${AP}" fill="none" stroke="#eef1f6" stroke-width="${f1(s*.09)}" stroke-linecap="round"/>`
    +`<circle cx="${f1(bx)}" cy="${f1(by)}" r="${f1(s*.075)}" fill="#fff" stroke="#0d1626" stroke-width="2.2"/><path d="M${f1(bx-s*.035)},${f1(by-s*.06)}q${f1(s*.03)},${f1(s*.06)} 0,${f1(s*.12)}M${f1(bx+s*.035)},${f1(by-s*.06)}q${f1(-s*.03)},${f1(s*.06)} 0,${f1(s*.12)}" fill="none" stroke="#d6213a" stroke-width="1.6"/>`;
  const glove=`<ellipse cx="${f1(gx)}" cy="${f1(gy)}" rx="${f1(s*.1)}" ry="${f1(s*.12)}" fill="#a8652f" stroke="#0d1626" stroke-width="2.2"/><path d="M${f1(gx-s*.05)},${f1(gy-s*.04)}h${f1(s*.1)}M${f1(gx-s*.05)},${f1(gy+s*.02)}h${f1(s*.1)}" stroke="#5b3417" stroke-width="1.6"/>`;
  return`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="${id}g" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="${cardMix('#3a4a6b',glow,.12)}"/><stop offset="1" stop-color="#151b29"/></radialGradient><filter id="${id}b"><feGaussianBlur stdDeviation="14"/></filter></defs>
    <rect width="${W}" height="${H}" fill="url(#${id}g)"/>${rays}<ellipse cx="${cx}" cy="${f1(H*.55)}" rx="${f1(W*.38)}" ry="${f1(H*.42)}" fill="${glow}" opacity=".22" filter="url(#${id}b)"/>
    <ellipse cx="${cx}" cy="${f1(fy)}" rx="${f1(s*.6)}" ry="${f1(s*.1)}" fill="#8a5a3c" opacity=".55"/><rect x="${f1(cx-s*.12)}" y="${f1(fy-s*.025)}" width="${f1(s*.24)}" height="${f1(s*.04)}" rx="${f1(s*.01)}" fill="#f4f1ea" opacity=".9"/>
    ${pawn(cx,fy,s,['#eef1f6','#2a3550'],null,'')}${glove}${ball}</svg>`;
}
// 좌/우투 문양: 가운데 마운드와 투수판, 투구손 쪽으로 팔이 올라가는 호와 공(반대쪽은 연한 점선). 좌/우타 문양과 같이 '좌 = 왼쪽'
function throwMark(hand){
  const L=hand==='L',N='#1d2a44',D='#b4bccb',arm=(g,on)=>{const x0=30+g*6,x1=30+g*21,y1=6;return`<path d="M${x0},18 Q${30+g*21},17.5 ${x1},${y1+4}" fill="none" stroke="${on?N:D}" stroke-width="${on?3.6:1.8}" stroke-linecap="round"${on?'':' stroke-dasharray="2.2 2.6"'}/>${on?`<circle cx="${x1}" cy="${y1}" r="4.6" fill="#fff" stroke="${N}" stroke-width="1.8"/><path d="M${x1-1.8},${y1-3.6}q1.4,3.6 0,7.2M${x1+1.8},${y1-3.6}q-1.4,3.6 0,7.2" fill="none" stroke="#d6213a" stroke-width="1"/>`:''}`};
  return`<svg viewBox="0 0 60 25" role="img" aria-label="${L?'좌투':'우투'}"><ellipse cx="30" cy="21.2" rx="16" ry="3.4" fill="#c79a6b" stroke="${N}" stroke-width="1.3"/><rect x="25" y="19.4" width="10" height="2.4" rx=".6" fill="#fff" stroke="${N}" stroke-width="1.1"/>${arm(-1,L)}${arm(1,!L)}</svg>`;
}
function pitCard(k){
  const P=PCARDS[k];if(!P)return'';
  return`<div class="bcard pcard" style="--rc:${PCOL}"><div class="bc-art">${pitArt(k)}</div>
    <span class="bc-side" title="${P.hand==='L'?'좌투':'우투'}">${throwMark(P.hand)}</span>
    <div class="bc-nm"><b>${P.n}</b></div>
    <span class="bc-race"><svg viewBox="-10 -10 20 20" aria-hidden="true"><circle r="7" fill="#fff"/><path d="M-3,-6q2.6,6 0,12M3,-6q-2.6,6 0,12" fill="none" stroke="#d6213a" stroke-width="1.6"/></svg><i>투수</i></span></div>`;
}
