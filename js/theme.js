// 화면 테마: 라이트(기본) / 다크 / 실시간(해가 떠 있으면 라이트, 일몰부터 일출 전까지 다크)
// 로딩 화면 색도 정해야 해서 <head>에서 가장 먼저 불러옴
const THEME=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
// 위치 권한을 묻지 않고, 기기 시간대의 대표 도시 좌표로 해의 높이를 계산
const TZ_POS={'Asia/Seoul':[37.57,126.98],'Asia/Pyongyang':[39.02,125.75],'Asia/Tokyo':[35.68,139.77],'Asia/Shanghai':[31.23,121.47],'Asia/Taipei':[25.05,121.5],'Asia/Hong_Kong':[22.28,114.15],'Asia/Macau':[22.2,113.55],'Asia/Manila':[14.6,121],'Asia/Ho_Chi_Minh':[10.75,106.67],'Asia/Saigon':[10.75,106.67],'Asia/Bangkok':[13.75,100.52],'Asia/Kuala_Lumpur':[3.17,101.7],'Asia/Singapore':[1.28,103.85],'Asia/Jakarta':[-6.17,106.8],'Asia/Kolkata':[28.6,77.2],'Asia/Calcutta':[28.6,77.2],'Asia/Dubai':[25.3,55.3],'Asia/Riyadh':[24.63,46.72],'Asia/Jerusalem':[31.78,35.22],'Asia/Tashkent':[41.33,69.3],'Asia/Almaty':[43.25,76.95],'Asia/Ulaanbaatar':[47.92,106.88],'Asia/Vladivostok':[43.17,131.93],
  'Europe/London':[51.5,-.12],'Europe/Dublin':[53.33,-6.25],'Europe/Lisbon':[38.72,-9.13],'Europe/Madrid':[40.4,-3.68],'Europe/Paris':[48.87,2.33],'Europe/Brussels':[50.83,4.33],'Europe/Amsterdam':[52.37,4.9],'Europe/Berlin':[52.5,13.37],'Europe/Zurich':[47.38,8.53],'Europe/Rome':[41.9,12.48],'Europe/Vienna':[48.22,16.33],'Europe/Prague':[50.08,14.43],'Europe/Warsaw':[52.25,21],'Europe/Stockholm':[59.33,18.05],'Europe/Oslo':[59.92,10.75],'Europe/Copenhagen':[55.67,12.58],'Europe/Helsinki':[60.17,24.97],'Europe/Athens':[37.97,23.72],'Europe/Istanbul':[41.02,28.97],'Europe/Kiev':[50.43,30.52],'Europe/Kyiv':[50.43,30.52],'Europe/Moscow':[55.76,37.62],
  'America/New_York':[40.71,-74],'America/Toronto':[43.65,-79.38],'America/Detroit':[42.33,-83.05],'America/Chicago':[41.85,-87.65],'America/Denver':[39.74,-104.98],'America/Phoenix':[33.45,-112.07],'America/Los_Angeles':[34.05,-118.24],'America/Vancouver':[49.27,-123.12],'America/Edmonton':[53.55,-113.47],'America/Anchorage':[61.22,-149.9],'Pacific/Honolulu':[21.3,-157.86],'America/Mexico_City':[19.4,-99.15],'America/Puerto_Rico':[18.47,-66.1],'America/Santo_Domingo':[18.47,-69.9],'America/Havana':[23.13,-82.37],'America/Caracas':[10.5,-66.93],'America/Panama':[8.97,-79.53],'America/Bogota':[4.6,-74.08],'America/Lima':[-12.05,-77.05],'America/Sao_Paulo':[-23.53,-46.62],'America/Argentina/Buenos_Aires':[-34.6,-58.45],'America/Buenos_Aires':[-34.6,-58.45],'America/Santiago':[-33.45,-70.67],
  'Australia/Sydney':[-33.87,151.22],'Australia/Melbourne':[-37.82,144.97],'Australia/Brisbane':[-27.47,153.03],'Australia/Adelaide':[-34.92,138.58],'Australia/Perth':[-31.95,115.85],'Pacific/Auckland':[-36.87,174.77],'Pacific/Guam':[13.47,144.75],'Africa/Cairo':[30.05,31.25],'Africa/Johannesburg':[-26.25,28],'Africa/Lagos':[6.45,3.4],'Africa/Nairobi':[-1.28,36.82]};
function sunPos(){let z='';try{z=Intl.DateTimeFormat().resolvedOptions().timeZone}catch(e){}if(TZ_POS[z])return TZ_POS[z];
  // 표에 없는 시간대: 경도는 표준시로, 위도는 서머타임이 있는 철로 어림
  const y=new Date().getFullYear(),a=-new Date(y,0,1).getTimezoneOffset(),b=-new Date(y,6,1).getTimezoneOffset();return[a>b?-35:a<b?45:25,Math.min(a,b)/4]}
// 해의 높이(도). 일출·일몰은 해의 윗변이 지평선에 닿는 −0.833도
function sunAlt(ms,[lat,lon]){const R=Math.PI/180,n=ms/864e5-10957.5,g=(357.529+.98560028*n)*R,l=(280.459+.98564736*n+1.915*Math.sin(g)+.02*Math.sin(2*g))*R,e=(23.439-4e-7*n)*R,ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l)),d=Math.asin(Math.sin(e)*Math.sin(l)),h=((18.697374558+24.06570982441908*n)%24*15+lon)*R-ra;
  return Math.asin(Math.sin(lat*R)*Math.sin(d)+Math.cos(lat*R)*Math.cos(d)*Math.cos(h))/R}
const isNight=(ms=Date.now(),p=sunPos())=>sunAlt(ms,p)<-.833;
// 다음에 바뀌는 시각(하루 안에 없으면 null: 극지방)
let sunNx={};
function sunNext(){const now=Date.now(),p=sunPos(),k=p.join();if(sunNx.k===k&&now>=sunNx.from&&now<sunNx.to)return sunNx.at;const n=isNight(now,p);let at=null;for(let m=1;m<=1440;m++)if(isNight(now+m*6e4,p)!==n){at=now+m*6e4;while(isNight(at-1000,p)!==n)at-=1000;break}sunNx={k,from:now,to:at||now+36e5,at};return at}
// 고른 값: light · dark · auto(실시간)
const themeSet=()=>{try{const v=localStorage.getItem('sbb-theme');return v==='dark'||v==='auto'?v:'light'}catch(e){return themeMem}};
let themeMem='light';
function themeApply(){const s=themeSet(),d=s==='dark'||s==='auto'&&isNight(),E=document.documentElement;if(d)E.dataset.theme='dark';else delete E.dataset.theme;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=d?'#0c1524':'#f2f5fa'}
function themePick(v){themeMem=v;try{localStorage.setItem('sbb-theme',v)}catch(e){}themeApply()}
// 설정에 보일 글
function themeLabel(){const s=themeSet();if(s!=='auto')return s==='dark'?'다크':'라이트';const at=sunNext(),D=at&&new Date(Math.round(at/6e4)*6e4),h=D&&D.getHours();return'실시간'+(D?` · ${h<12?'오전':'오후'} ${h%12||12}:${String(D.getMinutes()).padStart(2,'0')}부터 ${THEME()==='dark'?'라이트':'다크'}`:'')}
themeApply();
// 켜 둔 채로 해가 뜨거나 져도 바뀌게
setInterval(()=>{if(themeSet()==='auto')themeApply()},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)themeApply()});
