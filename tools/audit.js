// 逐則因果稽核：每個事件 × 每個選項（含逾時）都實際執行
require('../src/events.js');const E=require('../src/engine.js');const bad=[];let n=0;const no=(c,t)=>c||bad.push(t);
for(const ev of EVENTS)for(let i=-1;i<Math.max(1,ev.opts.length);i++){const s=E.newGame();s.sus=50;s.slave=50;s.free=50;s.slot=8;
 let opts=ev.opts;if(ev.id==='finale'){s.slot=13;s.plan[14]='finale';const p=E.nextEvent(s);opts=p.opts;s.sus=s.slave=s.free=50}else s.pend={ev,opts};
 const a=E.answer(s,i<0?'timeout':i),b=E.isBoss(ev),tag=ev.id+'／'+a.op.label;n++;
 if(!b){no(a.d[0]===0||a.op.cause&&a.notes.includes(a.op.cause),tag+' 非老闆卻動疑心');no(a.d[1]===0,tag+' 非老闆卻動奴性')}
 else{if(a.d[1]>0)no(['comply','bound'].includes(a.op.kind),tag+' 沒順從卻漲奴性 '+a.d[1]);if(a.op.kind==='comply'){no(a.d[1]>0,tag+' 順從卻沒漲奴性');no(a.d[2]<0,tag+' 秒回卻沒花時間');no(a.d[0]<=0,tag+' 秒回疑心卻漲')}if(['read','ignore'].includes(a.op.kind))no(a.d[0]>0,tag+' 不理老闆疑心沒漲')}
 if(i<0&&ev.who==='boss')no(a.react.includes('？'),tag+' 逾時沒補？');if(!a.op.kind.match(/read|ignore|cat/)&&i>=0&&ev.who!=='sys')no(a.send.length,tag+' 沒送出')}
for(const ev of EVENTS){if(ev.id!=='finale')no(ev.opts.length>=3&&ev.opts.length<=4,ev.id+' 選項數');no(!ev.arrive||ev.arrive.cause,ev.id+' 缺因果');const t=JSON.stringify([ev.msgs,ev.opts]);no(!/男友|女友|老公/.test(t),ev.id+' 稱呼');no(!ev.msgs.some(m=>m.cat!=null),ev.id+' 對方傳貓貼圖');no(ev.who!=='boss'||!ev.msgs.some(m=>m.from),ev.id);no(ev.who!=='group'||ev.msgs.every(m=>m.from||m.sys),ev.id+' 群組缺發言者')}
// 全局檢查條件事件前因
let g=0,m=0;for(;g<20000;g++){const s=E.newGame();let slept=0,cat=0,ids={};while(!s.over&&!s.done){const p=E.nextEvent(s),d=p.ev.id;if(ids[d])bad.push('重複 '+d);ids[d]=1;
 if(d==='caught'&&!slept)bad.push('沒假睡卻抓包');if(d==='rescue'&&!(s.rel.bb.reduce((a,b)=>a+b,0)/s.rel.bb.length>=.8))bad.push('救援前提');if(d==='shield'&&!(s.rel.chen.reduce((a,b)=>a+b,0)/s.rel.chen.length>=.7))bad.push('擋刀前提');if(d==='catbetray'&&cat<3)bad.push('貓出賣前提');if(d==='ticket2'&&!ids.ticket||d==='ktv2'&&!ids.ktv)bad.push('續集前提');if(d==='momcall'&&!['read','ignore'].includes(s.lastK.mom))bad.push('媽媽來電前提');
 if(s.over)break;const a=E.answer(s,Math.random()<.05?'timeout':Math.floor(Math.random()*p.opts.length));if(a.op.kind==='sleep')slept++;if(a.op.kind==='cat')cat++}if(s.done){m++;if(!['mom','bb','chen'].every(w=>EVENTS.some(e=>e.who===w&&ids[e.id])))bad.push('缺角色')}}
console.log('稽核',EVENTS.length,'則、',n,'種回應＋隨機',g,'局；問題',bad.length,[...new Set(bad)].slice(0,30))
