require('../src/events.js');const E=require('../src/engine.js'),fs=require('fs');
let sd=(+process.argv[3]||1)*7919;const rng=()=>{sd=(sd+0x6D2B79F5)|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const by=(...ks)=>(op)=>{for(const k of ks){const i=op.findIndex(x=>x.kind===k);if(i>=0)return i}return -1};
const best=(op,f)=>op.map((x,i)=>[f(x),i]).sort((a,b)=>b[0]-a[0])[0][1];
const rnd=op=>Math.floor(rng()*op.length);
const good=op=>best(op,x=>x.sell?-1:x.g??(x.f||0)/20);
const cov={e:{},t:{}};
const S={
 全裝死:(p)=>{const i=by('ignore')(p.opts);return i<0?'timeout':i},
 全已讀:(p)=>{const i=by('read','ignore')(p.opts);return i<0?'timeout':i},
 全逾時:()=>'timeout',
 全秒回:p=>{const i=by('comply')(p.opts);return i<0?good(p.opts):i},
 全界線:p=>{const i=by('bound')(p.opts);return i<0?good(p.opts):i},
 全假睡:p=>{const i=by('sleep','ignore','read')(p.opts);return i<0?'timeout':i},
 貼圖狂傳:p=>{const i=by('cat')(p.opts);return i<0?rnd(p.opts):i},
 純亂按:p=>rnd(p.opts),
 混合判斷:(p,s)=>{const{ev,opts}=p;if(E.isBoss(ev)){if(ev.urg==='R'){const i=ev.id==='atall'?by('bound')(opts):by('comply')(opts);return i}
   if(ev.id==='finale')return by('bound')(opts);
   if(ev.urg==='F'&&s.streak===0&&s.sus<32){const i=by('read','ignore')(opts);if(i>=0)return i}const i=by('bound','cat','act')(opts);return i<0?good(opts):i}return good(opts)}};
// 擬真玩家：每人有自己的偏好，再加上雜訊，用來估計比例
const human=()=>{const u=()=>Math.pow(rng(),1.6),w={comply:.2+u()*2.2,bound:.5+u()*2,excuse:.6,read:u()*1.4,ignore:u()*1.2,cat:u()*1.8,sleep:u()*1.6,act:1},kind=rng()*2.2,evil=Math.pow(rng(),2.5)*3,skill=rng(),slow=rng()*.06;
 return p=>{if(rng()<slow)return'timeout';const b=E.isBoss(p.ev);const v=p.opts.map(x=>{let q=w[x.kind];if(b){if(p.ev.urg==='R')q*=x.kind==='comply'?1+3*skill:1-.6*skill;if(p.ev.urg==='F'&&x.kind==='comply')q*=1-.7*skill}else q=(.25+(x.g??.5)*kind)*(x.kind==='cat'?.4+w.cat:x.kind==='read'||x.kind==='ignore'?.3+w.read+w.ignore:1);if(x.sell)q=evil*.8;return Math.max(q,.02)});let r=rng()*v.reduce((a,b)=>a+b,0);for(let i=0;i<v.length;i++)if((r-=v[i])<=0)return i;return v.length-1}};
function play(f){const s=E.newGame(rng);while(!s.over&&!s.done){const p=E.nextEvent(s);if(s.over)break;E.answer(s,f(p,s))}return s}
const pc=(o,n)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+(v/n*100).toFixed(1)).join(', ');
const N=+process.argv[2]||20000;
for(const k in S){const e={},r={};let a=[0,0,0,0],n=1000;for(let i=0;i<n;i++){const s=play(S[k]),d=E.ending(s);e[d]=(e[d]||0)+1;const q=E.roast(s);if(q.score>=50)cov.t[q.key+q.tier]=(cov.t[q.key+q.tier]||0)+1;cov.e[d]=(cov.e[d]||0)+1;r[q.title+'/'+q.rank]=(r[q.title+'/'+q.rank]||0)+1;a[0]+=s.sus;a[1]+=s.slave;a[2]+=s.free;a[3]+=s.slot+1}
 console.log('【'+k+'】疑心/奴性/自由/則數',a.map(v=>(v/n).toFixed(0)).join('/'),'\n  結局',pc(e,n),'\n  銳評',pc(r,n).split(', ').slice(0,4).join(', '))}
const e={},t={},rk={},ids={},kk={},top={};let bad=0;
for(let i=0;i<N;i++){const s=play(human()),d=E.ending(s);e[d]=(e[d]||0)+1;const q=E.roast(s);if(q.score>=50){t[q.key+q.tier]=(t[q.key+q.tier]||0)+1}rk[q.rank]=(rk[q.rank]||0)+1;top[q.key]=(top[q.key]||0)+1;if(q.combo&&q.rank==='UR'&&q.score<95)kk.combo=(kk.combo||0)+1;s.log.forEach(l=>ids[l.id]=(ids[l.id]||0)+1);
 if(!s.over){const w=new Set(s.log.map(l=>EVENTS.find(v=>v.id===l.id).who));if(!['mom','bb','chen'].every(x=>w.has(x))||s.log.length!==15||new Set(s.log.map(l=>l.id)).size!==15)bad++}}
console.log('\n擬真玩家',N,'局\n結局('+Object.keys(e).length+'/17)',pc(e,N),'\n稱號('+Object.keys(t).length+'/27)',pc(t,N),'\n主指標',pc(top,N),'\n稀有度',pc(rk,N),'罕見組合UR',((kk.combo||0)/N*100).toFixed(2),'\n不合骨架局數',bad,'\n事件('+Object.keys(ids).length+'/'+EVENTS.length+')',pc(ids,N));
const f=(o)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,+(v/N*100).toFixed(1)]));
fs.writeFileSync('tools/part'+(process.argv[3]||1)+'.json',JSON.stringify({N,e,rk,t,cov}));
