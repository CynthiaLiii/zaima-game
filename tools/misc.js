// 倒數、暫停、規則彈窗、點名、開關、桌機
const {launch}=require('./cdp');(async()=>{const b=await launch(),ok=[];const T=(n,v)=>ok.push((v?'✓ ':'✗ ')+n);
await b.size(360,640,2);await b.goto('file:///'+process.cwd().replace(/\\/g,'/').replace(/^\/c/,'C:')+'/index.html');
await b.eval(`document.querySelector('#ru').click()`);T('開始畫面可開規則',await b.eval(`!document.querySelector('#modal').hidden`));await b.shot('tools/shots/rule.png');
await b.eval(`document.querySelector('.x').click();document.querySelector('#go').click()`);
const until=async(e,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){if(await b.eval(e))return true;await b.eval(`document.querySelector('#msgs').click()`);await b.wait(50)}return false};
await until('!!opts');await b.wait(600);await b.eval(`document.querySelector('#bRule').click()`);let a=await b.eval('opts.t');await b.wait(1200);T('規則開啟時倒數停止',Math.abs(await b.eval('opts.t')-a)<60);
await b.eval(`document.querySelector('.x').click();document.querySelector('#bPause').click()`);a=await b.eval('opts.t');await b.wait(900);T('暫停時倒數停止',Math.abs(await b.eval('opts.t')-a)<60);await b.eval(`document.querySelector('#rs').click()`);
const t0=Date.now(),left=8000-await b.eval('opts.t');while(await b.eval('!!opts')&&Date.now()-t0<12000)await b.wait(40);T('倒數 8 秒準時歸零（誤差 '+Math.abs(Date.now()-t0-left)+'ms）',Math.abs(Date.now()-t0-left)<400);
await b.wait(1700);T('老闆補「？」',await b.eval(`rooms.boss.a.some(m=>m.t==='？'&&!m.me)`));T('仍標未讀',await b.eval(`rooms.boss.a.some(m=>m.rd==='未讀')`));
await until('S.slot>=1&&!!opts');await b.eval('S.streak=3');await b.eval(`opts.pick(opts.list.findIndex(o=>o.kind!=='ignore'&&o.kind!=='read'))`);
await until("opts&&['boss','group'].includes(cur)||S.over",20000);await b.eval('S.streak=3;opts.pick(0)').catch(()=>{});
// 直接驗引擎的點名規則：200 局
T('連三次不理後無裝死／已讀選項',await b.eval(`(()=>{let n=0;for(let i=0;i<200;i++){const s=newGame();while(!s.over&&!s.done){if(s.slot>=0)s.streak=3;const p=nextEvent(s);if(s.over)break;if(p.forced){n++;if(p.opts.some(o=>o.kind==='read'||o.kind==='ignore')||p.opts.length<3)return false}answer(s,0)}}return n>200})()`));
await b.eval(`open('boss');document.querySelector('#bSnd').click();document.querySelector('#bVib').click()`);T('音效震動可關',await b.eval('!snd&&!vib'));
let see=true;for(const r of await b.eval('Object.keys(rooms)')){await b.eval(`document.querySelector('#back').click()`);if(r==='boss')await b.shot('tools/shots/list.png');await b.eval(`document.querySelector('[data-r="${r}"]').click()`);see=see&&await b.eval(`view==='${r}'&&document.querySelectorAll('#msgs .m,#msgs .sy').length>0`)}T('可翻看各聊天室',see);
await b.eval('home()');T('可回開始畫面',await b.eval(`!document.querySelector('#start').hidden`));await b.eval(`document.querySelector('#bk').click()`);await b.shot('tools/shots/book.png');await b.eval(`document.querySelector('.x').click()`);
await b.size(1280,800,1,false);await b.eval(`document.querySelector('#go').click()`);await until('!!opts');await b.shot('tools/shots/desktop.png');
console.log(ok.join('\n'),'\n錯誤',JSON.stringify(b.errors));await b.close()})();
