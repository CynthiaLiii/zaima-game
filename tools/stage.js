const {launch}=require('./cdp');(async()=>{const b=await launch();await b.size(375,667,2);await b.goto('file:///'+process.cwd().replace(/\\/g,'/').replace(/^\/c/,'C:')+'/index.html');
const until=async(e,fast=true)=>{const t=Date.now();while(Date.now()-t<15000){if(await b.eval(e))return true;if(fast)await b.eval(`document.querySelector('#msgs').click()`);await b.wait(40)}console.log('✗ 等不到',e)};
await b.eval(`const _c=choose;choose=(s,i)=>i===1?EVENTS.find(e=>e.id==='praise'):i===2?EVENTS.find(e=>e.id==='wrongroom'):i===3?EVENTS.find(e=>e.id==='article'):_c(s,i);document.querySelector('#go').click()`);
await until(`document.querySelector('#banner').classList.contains('on')`,false);await b.wait(350);await b.shot('tools/shots/z-banner.png');
await until('opts&&S.slot===0');await b.eval('opts.pick(3)');
await until('opts&&S.slot===1');await b.shot('tools/shots/z-praise.png');console.log('老闆貼圖在左邊且在老闆聊天室',await b.eval(`view==='boss'&&[...document.querySelectorAll('.sk')].every(e=>!e.closest('.me'))`));await b.eval('opts.pick(0)');
await until('opts&&S.slot===2');console.log('收回後訊息已消失',await b.eval(`!document.querySelector('#msgs').innerText.includes('麻將')`));await b.eval('S.streak=3;opts.pick(3)');
await until(`document.querySelector('#banner').innerText.includes('私訊')||document.querySelector('#banner').innerText.includes('有人知道')||opts&&S.slot===3`);await b.wait(300);await b.shot('tools/shots/z-forced-banner.png');
await until('opts&&S.slot===3');await b.shot('tools/shots/z-forced.png');console.log('點名後選項',await b.eval(`JSON.stringify(opts.list.map(o=>o.label))`),'點名訊息在群組',await b.eval(`rooms.group.a.some(m=>m.t&&m.t.startsWith('@你'))`));
// 結算卡最長文字
await b.eval(`opts=null;run++`);
for(const[w,h]of[[375,667],[360,640],[320,568]]){await b.size(w,h,2);console.log(w+'x'+h,await b.eval(`(()=>{const _r=roast,_e=ending;let bad=0,min=1,n=0;for(const e in ENDINGS)for(const k in LADDER)for(let t=0;t<3;t++){const base=_r(S);ending=()=>e;roast=()=>({...base,key:k,title:LADDER[k][t][0],line:LADDER[k][t][1],rank:'UR',close:true,sub:'邊秒回老闆邊收長輩圖的狠人'});showResult();n++;const c=document.querySelector('#card').getBoundingClientRect(),a=document.querySelector('.tip').getBoundingClientRect();min=Math.min(min,+document.querySelector('#card').style.zoom);if(c.top<0||a.bottom>innerHeight+.5||c.right>innerWidth||document.querySelector('#card').scrollWidth>document.querySelector('#card').clientWidth)bad++}roast=_r;ending=_e;return n+' 種組合，超出 '+bad+'，最小縮放 '+min})()`))}
console.log('錯誤',JSON.stringify(b.errors));await b.close()})()
