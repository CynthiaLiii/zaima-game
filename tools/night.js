// 媽媽傳晚安圖 → 最後轉傳給老闆
const {launch}=require('./cdp');(async()=>{const b=await launch();await b.size(375,667,2);await b.goto('file:///'+process.cwd().replace(/\\/g,'/')+'/index.html');
await b.eval(`const _c=choose;choose=(s,i)=>i===1?EVENTS.find(e=>e.id==='night'):i===2?(s.slot=14,EVENTS.find(e=>e.id==='finale')):_c(s,i);document.querySelector('#go').click()`);
const until=async e=>{for(let i=0;i<250;i++){if(await b.eval(e))return;await b.eval(`document.querySelector('#msgs').click()`);await b.wait(40)}console.log('✗',e)};
const pic=()=>b.eval(`JSON.stringify([...document.querySelectorAll('#msgs .ph')].map(i=>({聊天室:view,玩家傳:!!i.closest('.me'),比例正確:Math.abs(i.offsetWidth/i.offsetHeight-i.naturalWidth/i.naturalHeight)<.02,alt:i.alt})))`);
await until('opts&&S.slot===0');await b.eval('opts.pick(1)');await until('opts&&S.log.length===1');await b.wait(250);console.log(await pic());await b.shot('tools/shots/n1.png');await b.eval('opts.pick(0)');
await until('opts&&S.log.length===2');await b.eval(`opts.pick(opts.list.findIndex(o=>o.flag==='momwin'))`);await b.wait(500);console.log(await pic());await b.shot('tools/shots/n2.png');
await until(`!document.querySelector('#result').hidden`);await b.wait(300);console.log('結局',await b.eval('R.name+"｜"+R.desc'),'錯誤',JSON.stringify(b.errors));await b.shot('tools/shots/n3.png');await b.close()})()
