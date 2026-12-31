// 不點擊跳過、立刻作答，量每則訊息的等待秒數：node tools/pace.js 檔案
const {launch}=require('./cdp');(async()=>{const b=await launch();await b.size(375,667,1);await b.goto('file:///'+process.cwd().replace(/\\/g,'/')+'/'+process.argv[2]);
await b.eval(`let z=7;Math.random=()=>(z=z*16807%2147483647)/2147483647;document.querySelector('#go').click()`);let t=Date.now(),a=[];while(a.length<11&&Date.now()-t<70000&&await b.eval(`document.querySelector('#result').hidden`)){if(await b.eval('!!opts')){a.push(Date.now());await b.eval('opts.pick(Math.min(2,opts.list.length-1))')}await b.wait(30)}
const d=a.slice(1).map((x,i)=>(x-a[i])/1000);console.log(process.argv[2],'平均',(d.reduce((x,y)=>x+y,0)/d.length).toFixed(2),'秒｜各則',d.map(x=>x.toFixed(1)).join(' '));await b.close()})()
