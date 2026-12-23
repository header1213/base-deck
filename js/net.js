// 실시간 대전 연결(Claude room / PeerJS)
// ── 실시간 대전 연결: 방 코드마다 이름 붙은 방에 들어가고, 각자의 상태(팀 구성·행동 기록)를 presence로 공유
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let roomCap=null;
// Claude 밖(GitHub Pages 등)에서 열면 PeerJS로 직접 연결. room과 같은 모양(presence/onPeers/leave)으로 감쌈
const PEER_PREFIX='hdr1213-basedeck-';
function loadPeerJS(){return window.Peer?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.3/dist/peerjs.min.js';s.onload=ok;s.onerror=()=>no(new Error('연결 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'));document.head.appendChild(s)})}
async function peerRoom(code,host){
  await loadPeerJS();
  let pres={},other=null,otherAt=0,conn=null,h=null,onC=null,closed=false,retryT=null;
  const peers=()=>{const L=[{peer:'me',by:null,isMe:true,sameTab:true,kind:'viewer',guest:false,presence:pres,updatedAt:Date.now()}];if(other&&conn&&conn.open)L.push({peer:'other',by:null,isMe:false,sameTab:false,kind:'viewer',guest:false,presence:other,updatedAt:otherAt});return L};
  const tell=()=>{h&&h({peers:peers(),joined:[],left:[],updated:[]});onC&&onC(!!(conn&&conn.open))};
  const send=()=>{if(conn&&conn.open)try{conn.send({pres})}catch(e){}};
  const wire=c=>{conn=c;c.on('open',()=>{send();tell()});c.on('data',d=>{if(d&&d.pres&&typeof d.pres==='object'){other=d.pres;otherAt=Date.now();tell()}});
    c.on('close',()=>{if(conn===c){conn=null;other=null;tell();if(!host&&!closed)retry()}});c.on('error',()=>{})};
  const peer=await new Promise((ok,no)=>{const p=host?new Peer(PEER_PREFIX+code):new Peer();
    p.on('open',()=>ok(p));p.on('error',e=>{if(e.type==='unavailable-id')no(new Error('이미 쓰는 방 코드예요. 다시 만들어 주세요.'));else if(e.type==='peer-unavailable'){if(!conn||!conn.open)no(new Error('그 코드의 방을 찾지 못했어요.'))}else no(new Error('연결 서버에 접속하지 못했어요 ('+e.type+')'))})});
  const connect=()=>new Promise((ok,no)=>{const c=peer.connect(PEER_PREFIX+code,{reliable:true});wire(c);const t=setTimeout(()=>no(new Error('그 코드의 방을 찾지 못했어요.')),12000);c.on('open',()=>{clearTimeout(t);ok()})});
  const retry=()=>{clearTimeout(retryT);retryT=setTimeout(()=>{if(closed)return;if(peer.disconnected)peer.reconnect();connect().catch(()=>retry())},2000)};
  if(host)peer.on('connection',c=>{if(conn&&conn.open){c.close();return}wire(c)});else await connect();
  peer.on('disconnected',()=>{if(!closed)setTimeout(()=>{try{peer.reconnect()}catch(e){}},1500)});
  return{presence:async patch=>{pres=JSON.parse(JSON.stringify({...pres,...patch}));send();tell()},
    onPeers:(fn)=>{h=fn;setTimeout(tell,0);return()=>{h=null}},onConnection:fn=>{onC=fn;setTimeout(tell,0);return()=>{onC=null}},
    connected:()=>!!(conn&&conn.open)||host&&!peer.disconnected,leave:async()=>{closed=true;clearTimeout(retryT);try{peer.destroy()}catch(e){}}};
}
async function netEnter(code,me){
  NET.status='busy';render();
  try{
    const inClaude=!!(window.claude&&window.claude.use);
    if(inClaude&&!roomCap)roomCap=await window.claude.use('room');
    if(inClaude&&!roomCap)throw new Error('이 화면에서는 실시간 연결을 쓸 수 없어요.');
    const R=inClaude?await roomCap.join('sbb-'+code):await peerRoom(code,me===0);
    Object.assign(NET,{room:R,code,me,peer:null,mine:[],ready:false,build:null,seed:0,inn:0,started:false,status:''});
    if(R.onConnection)R.onConnection(()=>{if(!G&&SET.step==='wait')render()});
    R.onPeers(onNetPeers,e=>{NET.status='';SET.msg='연결이 끊겼어요 ('+e.code+')';render()});
    netSend();
    // 내 덱으로 바로 준비 완료
    NET.ready=true;NET.build=JSON.parse(JSON.stringify(my()));if(me===0){NET.seed=(Math.random()*2**31)|0;NET.inn=GAME_INN}netSend();SET.step='wait';SET.modal=null;render();netCheck();
  }catch(e){NET.status='';SET.msg=e&&e.message&&!e.code?e.message:'방에 들어가지 못했어요'+(e&&e.code?` (${e.code})`:'');render()}
}
function onNetPeers(ch){
  NET.n=ch.peers.length;const L=ch.peers.filter(p=>!p.sameTab&&p.presence&&p.presence.app==='sbb'&&p.presence.team===1-NET.me).sort((a,b)=>b.updatedAt-a.updatedAt);
  const was=NET.peer;NET.peer=L[0]||null;
  if(!G){if(SET.step==='wait'){render();netCheck()}return}
  if(G.mode==='online'){if(!!was!==!!NET.peer)renderAct();netPump()}
}
// 타순 9명이 모두 실제 선수여야 함(빈칸 있으면 미완성)
const luFull=b=>lineupOf(b).every(k=>k&&PLAYERS[k]);
const buildOk=b=>b&&luFull(b)&&(b.pk==null||!!PCARDS[b.pk])&&Array.isArray(b.pit)&&b.pit.length>=NMIN&&b.pit.length<=NPIT&&b.pit.every(k=>PITCHES[k])&&pdOk(b.pit,b.pdeck)&&b.deck&&Object.keys(b.deck).every(k=>CARDS[k]&&!CARDS[k].tmp&&b.deck[k]>=1&&b.deck[k]<=MAX_COPY)&&deckN(b.deck)===DECK_N&&deckC(b.deck)<=DECK_COST;
function netCheck(){
  const P=NET.peer&&NET.peer.presence;
  if(NET.started||!NET.ready||!P||!P.ready||!buildOk(P.build))return;
  const host=NET.me===0?{seed:NET.seed,inn:NET.inn}:{seed:P.seed,inn:P.inn};
  if(!host.seed||![1,3,5,9].includes(host.inn))return;
  NET.started=true;const B=[];B[NET.me]=NET.build;B[1-NET.me]={pk:P.build.pk,pit:[...P.build.pit],pdeck:{...P.build.pdeck},deck:{...P.build.deck},hand:P.build.hand==='L'?'L':'R',lineup:Array.isArray(P.build.lineup)?[...P.build.lineup]:null,pos:Array.isArray(P.build.pos)?[...P.build.pos]:null};
  newGame('online',host.inn,B,host.seed);scrollTo(0,0);
}
function netLeave(){try{NET.room&&NET.room.leave()}catch(e){}Object.assign(NET,{room:null,peer:null,mine:[],ready:false,started:false,status:''})}

