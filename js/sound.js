// 소리: 웹 오디오 하나로 효과음과 배경음을 냄
// - 파일 효과음(audio/): 버튼 클릭·카드 섞기·카드 한 장·타격음·득점(보통 / 홈런·번개처럼)
// - 배경음: 지금은 없음(관중 소음 두 개를 섞은 곡이라 뺌). 다시 넣으려면 SND_FILES에 bgm 파일을 추가하고 설정 화면의 배경음 줄을 되살리면 sndBgm이 그대로 재생함
// - 합성 효과음: 홈 탭 전환·플레이 볼·필살기(파일 없이 그 자리에서 만들어 냄)
// - 브라우저는 사용자가 화면을 처음 누르기 전에는 소리를 못 내므로, 첫 터치 때 오디오를 깨우고 파일을 불러옴
// - 설정의 효과음/배경음 켜기·끄기는 localStorage('sbb-snd')에 저장
const SND={ctx:null,out:null,sfx:null,bgm:null,buf:{},want:false,src:null,
  on:(()=>{try{const s=JSON.parse(localStorage.getItem('sbb-snd'));if(s)return{sfx:s.sfx!==false,bgm:s.bgm!==false}}catch(e){}return{sfx:true,bgm:true}})()};
const SND_FILES={click:'audio/click.mp3',score:'audio/score.mp3',scoreBig:'audio/score-big.mp3',shuffle:'audio/card-shuffle.mp3',slide:'audio/card-slide.mp3',bat:'audio/bat-hit.mp3'};
const SND_VOL={sfx:.9,bgm:.75},BGM_IN=1.2,BGM_OUT=1.5;
function sndSave(){try{localStorage.setItem('sbb-snd',JSON.stringify(SND.on))}catch(e){}}
function sndUnlock(){
  try{
    if(!SND.ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
      // 아이폰: 무음 스위치를 따르고 다른 앱 음악과 섞이도록
      try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch(e){}
      const c=SND.ctx=new AC();SND.out=c.createGain();SND.out.connect(c.destination);
      SND.sfx=c.createGain();SND.sfx.gain.value=SND.on.sfx?SND_VOL.sfx:0;SND.sfx.connect(SND.out);
      SND.bgm=c.createGain();SND.bgm.gain.value=SND_VOL.bgm;SND.bgm.connect(SND.out);
      for(const[k,u]of Object.entries(SND_FILES))fetch(u+'?v='+VER).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()})
        .then(a=>new Promise((ok,no)=>c.decodeAudioData(a,ok,no))).then(b=>{SND.buf[k]=b;if(k==='bgm')sndBgm(SND.want)}).catch(()=>{});
    }
    if(SND.ctx.state==='suspended'&&!document.hidden)SND.ctx.resume().catch(()=>{});
  }catch(e){}
}
// 쓸 수 있는 오디오: 아직 첫 터치 전이거나 효과음을 껐으면 null
const sndC=()=>SND.ctx&&SND.on.sfx&&SND.ctx.state!=='closed'?SND.ctx:null;
// 파일 효과음. d초 뒤에 재생
function sfxFile(k,d=0,vol=1){const c=sndC(),b=SND.buf[k];if(!c||!b)return;
  try{const s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.value=vol;s.connect(g);g.connect(SND.sfx);s.start(c.currentTime+d)}catch(e){}}

// ── 합성 도구
// 소리 하나: 파형·주파수(시작→끝)·길이·크기. 짧게 올라갔다 지수로 사라짐
function tone(c,t,{type='sine',f,f2,dur,vol=.3,att=.004,lp,dst=SND.sfx}){
  const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0005,t+dur);
  let n=o;if(lp){const fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=lp;o.connect(fl);n=fl}
  n.connect(g);g.connect(dst);o.start(t);o.stop(t+dur+.02)}
let NOISE=null;
function noise(c,t,{dur,vol=.2,type='bandpass',f=2000,f2,q=1,att=.003,dst=SND.sfx}){
  if(!NOISE){NOISE=c.createBuffer(1,c.sampleRate,c.sampleRate);const d=NOISE.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=NOISE;s.loop=true;
  fl.type=type;fl.Q.value=q;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+att);g.gain.exponentialRampToValueAtTime(.0005,t+dur);
  s.connect(fl);fl.connect(g);g.connect(dst);s.start(t);s.stop(t+dur+.02)}
// 종소리: 기음과 어긋난 배음 몇 개가 각자 빨리 사라짐
function bell(c,t,f,vol=.22,dur=.9){[[1,1,1],[2.76,.45,.45],[5.4,.22,.25],[2,.3,.6]].forEach(([m,v,d])=>tone(c,t,{f:f*m,dur:dur*d,vol:vol*v,att:.002}))}

const SFX={
  // 버튼 클릭(공통): 파일
  click(){sfxFile('click')},
  // 홈 화면 탭 전환: 짧고 가벼운 '톡'
  tab(){const c=sndC();if(!c)return;const t=c.currentTime;
    tone(c,t,{type:'triangle',f:1500,f2:720,dur:.06,vol:.22,att:.002});noise(c,t,{dur:.025,vol:.05,type:'highpass',f:3500})},
  // 플레이 볼: 금관풍 올림 화음(솔-도-미-솔) 뒤 넓게 울리는 도 장화음
  playball(){const c=sndC();if(!c)return;const t=c.currentTime;
    noise(c,t,{dur:.07,vol:.16,type:'lowpass',f:1400,att:.001});tone(c,t,{f:150,f2:60,dur:.12,vol:.35,att:.001});
    [392,523.3,659.3].forEach((f,i)=>tone(c,t+.05+i*.075,{type:'sawtooth',f,dur:.2,vol:.1,lp:2600,att:.01}));
    [523.3,659.3,784,1046.5].forEach(f=>{tone(c,t+.28,{type:'sawtooth',f,dur:.75,vol:.065,lp:3000,att:.015});tone(c,t+.28,{type:'sawtooth',f:f*1.006,dur:.75,vol:.04,lp:2200,att:.015})});
    bell(c,t+.28,2093,.08,.8)},
  // 필살기: 띠가 들어오는 동안 차오르는 '쉬익' → 쾅(낮은 울림 + 번쩍이는 화음)
  special(){const c=sndC();if(!c)return;const t=c.currentTime,h=.2;
    noise(c,t,{dur:h+.04,vol:.13,f:500,f2:5000,q:2.5,att:h});tone(c,t,{type:'sawtooth',f:180,f2:720,dur:h+.04,vol:.06,lp:1800,att:h});
    tone(c,t+h,{f:120,f2:38,dur:.6,vol:.5,att:.002});noise(c,t+h,{dur:.55,vol:.18,type:'highpass',f:2500,att:.002});noise(c,t+h,{dur:.25,vol:.22,type:'lowpass',f:900,att:.002});
    [880,1318.5,1760,2637].forEach((f,i)=>{tone(c,t+h+.02,{type:'square',f,dur:.85,vol:.035,lp:5000,att:.01});tone(c,t+h+.02,{type:'triangle',f:f*1.008,dur:.85,vol:.05,att:.01})})},
  // 포수 미트에 공이 꽂히는 '퍽'
  mitt(){const c=sndC();if(!c)return;const t=c.currentTime;tone(c,t,{f:210,f2:70,dur:.11,vol:.34,att:.001});noise(c,t,{dur:.06,vol:.22,type:'lowpass',f:1500,att:.001})},
  // 득점: 파일. 홈런과 번개처럼(플래시) 득점은 더 긴 징글
  score(big){sfxFile(big?'scoreBig':'score')}
};

// 배경음: 경기 화면에 있는 동안 반복. 켜질 때·꺼질 때 서서히
function sndBgm(on){SND.want=on;const c=SND.ctx;if(!c)return;const play=on&&SND.on.bgm,t=c.currentTime;
  if(play&&!SND.src&&SND.buf.bgm){const s=c.createBufferSource(),g=c.createGain();s.buffer=SND.buf.bgm;s.loop=true;s.connect(g);g.connect(SND.bgm);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+BGM_IN);s.start(t);SND.src={s,g}}
  else if(!play&&SND.src){const{s,g}=SND.src;SND.src=null;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+BGM_OUT);try{s.stop(t+BGM_OUT+.05)}catch(e){}}}
function sndSet(k){SND.on[k]=!SND.on[k];sndSave();sndUnlock();
  if(k==='sfx'&&SND.sfx)SND.sfx.gain.value=SND.on.sfx?SND_VOL.sfx:0;if(k==='bgm')sndBgm(SND.want)}
// 첫 터치에 오디오 깨우기. 다른 탭으로 가면 멈췄다가 돌아오면 이어서
addEventListener('pointerdown',sndUnlock,true);addEventListener('keydown',sndUnlock,true);
document.addEventListener('visibilitychange',()=>{const c=SND.ctx;if(!c)return;if(document.hidden)c.suspend().catch(()=>{});else c.resume().catch(()=>{})});
