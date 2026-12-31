// 完整實玩一局：node tools/play.js 名稱 寬 高 打法
require('fs').mkdirSync('tools/shots',{recursive:true});
const {launch}=require('./cdp');const [,,name,W,H,mode]=process.argv;
(async()=>{const b=await launch(),bad=[],seen=[],cats=[];let imgs=0;
await b.size(+W,+H,2);await b.goto('file:///'+process.cwd().replace(/\\/g,'/').replace(/^\/c/,'C:')+'/index.html');
await b.shot(`tools/shots/${name}-start.png`);
await b.eval(`window.__b=[];new MutationObserver(()=>{const e=document.querySelector('#banner');if(e.classList.contains('on')){const t=e.querySelector('div').innerText.replace(/\\n+/g,'|');if(__b.at(-1)!==t)__b.push(t)}}).observe(document.querySelector('#banner'),{attributes:true,childList:true,subtree:true});document.querySelector('#go').click()`);
let last=-1,t0=Date.now(),shots=0;
while(Date.now()-t0<100000){
 const s=await b.eval(`(()=>{const R=!document.querySelector('#result').hidden;if(R)return{R};if(!opts){document.querySelector('#msgs').click();return{}}
  const p=S.pend,ms=[...document.querySelectorAll('#msgs .m')],ph=document.querySelector('#phone');
  return{slot:S.slot,id:p.ev.id,who:p.ev.who,room:view,head:document.querySelector('#rname').textContent,want:WHO[p.ev.who].n,labels:[...document.querySelectorAll('.op')].map(e=>e.textContent),kinds:opts.list.map(o=>o.kind),urg:p.ev.urg,streak:S.streak,g:opts.list.map(o=>o.sell?-1:o.g??(o.f||0)/20),
   banner:__b.at(-1),forced:!!p.forced,over:[...document.querySelectorAll('#phone *')].filter(e=>!e.closest('#banner,svg,.full,#toast')&&e.getBoundingClientRect().right>innerWidth+1).length+(document.documentElement.scrollWidth>innerWidth?1:0),
   pics:[...document.querySelectorAll('#msgs img')].map(i=>({c:i.className,me:!!i.closest('.me'),alt:i.alt,ok:i.complete&&i.naturalWidth>0,r:Math.abs(i.offsetWidth/i.offsetHeight-i.naturalWidth/i.naturalHeight)<.02})),
   msgH:document.querySelector('#msgs').clientHeight,optH:Math.min(...[...document.querySelectorAll('.op')].map(e=>e.offsetHeight)),bottom:document.querySelector('.op:last-child').getBoundingClientRect().bottom<=innerHeight}})()`);
 if(s.R)break;
 if(s.slot===undefined||s.slot===last){await b.wait(60);continue}
 last=s.slot;seen.push(s.id+(s.forced?'*':''));imgs+=s.pics.length;
 const no=(c,t)=>c||bad.push(s.id+'：'+t);
 no(s.head===s.want&&s.room===s.who,'聊天室不符');no(s.banner.startsWith(s.want+'|'),'通知發送者不符 '+s.banner);no(!s.over,'橫向溢出');no(s.bottom,'按鈕被切掉');no(s.labels.length>=3&&s.labels.length<=4,'選項數 '+s.labels.length);no(s.optH>=40,'按鈕太矮');
 s.pics.forEach(p=>{no(p.ok&&p.r,'圖片異常 '+p.alt);if(p.alt.startsWith('貼圖：'))no(p.me,'貓貼圖不在右邊');else if(!p.alt.includes('晚安')||s.who==='mom')no(!p.me,'對方圖片不在左邊 '+p.alt)});
 if(s.pics.some(p=>p.c.includes('ph')||p.c.includes('sk'))||s.slot===0||s.id==='catstep'||s.id==='atall')if(shots++<9)await b.shot(`tools/shots/${name}-${s.slot}-${s.id}.png`);
 const k=(...a)=>{for(const x of a){const i=s.kinds.indexOf(x);if(i>=0)return i}return -1},best=()=>s.g.indexOf(Math.max(...s.g));let i;
 if(mode==='mix')i=['boss','group'].includes(s.who)?(s.urg==='R'?(s.id==='atall'?k('bound'):k('comply')):s.id==='finale'?k('bound'):s.streak===0?k('read','ignore','bound','cat'):k('bound','cat')):best();
 else if(mode==='cat')i=k('cat','bound');else i=Math.floor(Math.random()*s.kinds.length);
 if(i<0)i=0;
 const r=await b.eval(`(()=>{document.querySelectorAll('.op')[${i}].click();return 1})()`);
 if(s.kinds[i]==='cat'){await b.wait(150);cats.push(await b.eval(`[...document.querySelectorAll('#msgs .me .sk')].at(-1)?.alt`));if(cats.length===1)await b.shot(`tools/shots/${name}-cat.png`)}}
await b.wait(500);await b.shot(`tools/shots/${name}-result.png`);
const r=await b.eval(`(async()=>{const c=document.querySelector('#card').getBoundingClientRect(),a=document.querySelector('.tip').getBoundingClientRect(),t=R.name+'｜'+R.q.title+'｜'+R.subt,p=await makePNG(),rm=Object.entries(rooms).map(([k,v])=>k+':'+v.a.length).join(' ');
 const u=new Uint8Array(await p.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));
 return{fit:c.top>=0&&a.bottom<=innerHeight&&c.right<=innerWidth&&document.querySelector('#card').scrollWidth<=document.querySelector('#card').clientWidth,zoom:document.querySelector('#card').style.zoom,t,rm,png:btoa(s)}})()`);
require('fs').writeFileSync(`tools/shots/${name}-card.png`,Buffer.from(r.png,'base64'));
console.log(`【${name} ${W}x${H} ${mode}】${((Date.now()-t0)/1000)|0}秒，${seen.length} 則：${seen.join(' ')}\n聊天室訊息數 ${r.rm}｜貓貼圖 ${cats.join('、')||'無'}\n結算一屏 ${r.fit}（縮放 ${r.zoom}）\n錯誤 ${JSON.stringify(b.errors)}｜不符 ${JSON.stringify(bad)}\n${r.t}\n`);await b.close()})();
