// 타구 결과 분포 계산기: js/data.js + js/defense.js 를 그대로 불러와 타구 종류별로 수천 번 굴려 본다.
// 사용: node tools/sim/outcomes.js [반복수]
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.join(__dirname,'..','..');
const src=['js/data.js','js/defense.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
const ctx={Math,console};vm.createContext(ctx);
vm.runInContext('let rnd=Math.random;let G={bases:[0,0,0],outs:0};\n'+src+'\nthis.API={defend,runPlay,setG:g=>{G=g}};',ctx);
const {defend,runPlay,setG}=ctx.API,N=+process.argv[2]||4000;
const cases=[['4N 가운데 완벽',10,0,1],['3F 높은 정타',10,4,1],['3N 가운데 정타',8,3,1],['2N 가운데 약',4,3,1],['4G 낮은 완벽',6,0,0],['3G 낮은 정타',4,2,0],['2G 낮은 약',3,2,0]];
const run=(d,tk,fly,bases,nolead)=>{const r={out:0,1:0,2:0,dp:0};for(let i=0;i<N;i++){setG({bases:[...bases],outs:0,nolead});const fd=defend(d,tk,!!fly);if(fd.caught){r.out++;continue}const R=runPlay(fd,false);if(R.outs.length>=2)r.dp++;const b=R.bat;if(b.out)r.out++;else r[Math.min(2,b.fin)]++}for(const k in r)r[k]=Math.round(r[k]/N*100);return r};
console.log('타구\t\t아웃\t단타\t2루타\t| 1루주자 병살(리드/견제)');
for(const [n,d,tk,fly] of cases){const a=run(d,tk,fly,[0,0,0],0),b=run(d,tk,fly,[1,0,0],0),c=run(d,tk,fly,[1,0,0],1);
  console.log(`${n}\t${a.out}%\t${a[1]}%\t${a[2]}%\t| ${b.dp}% / ${c.dp}%`)}
