// 極簡 CDP 驅動：啟動獨立的無頭 Chrome（自己的 profile），用完即關
const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');
exports.launch=async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zm-'));
  const p=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--hide-scrollbars','--allow-file-access-from-files','about:blank'],{stdio:'ignore'});
  const f=path.join(dir,'DevToolsActivePort');
  for(let i=0;i<100&&!(fs.existsSync(f)&&fs.readFileSync(f,'utf8').includes('\n'));i++)await new Promise(r=>setTimeout(r,100));
  const port=fs.readFileSync(f,'utf8').split('\n')[0];
  const t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type=='page');
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
  let id=0;const w={},errors=[];
  ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){w[d.id](d);delete w[d.id]}
    else if(d.method=='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);
    else if(d.method=='Runtime.consoleAPICalled'&&['error','warning'].includes(d.params.type))errors.push(d.params.args.map(a=>a.value||a.description).join(' '));
    else if(d.method=='Log.entryAdded'&&d.params.entry.level=='error')errors.push(d.params.entry.text+' '+(d.params.entry.url||''))};
  const send=(method,params={})=>new Promise(r=>{w[++id]=r;ws.send(JSON.stringify({id,method,params}))});
  await send('Page.enable');await send('Runtime.enable');await send('Log.enable');
  const b={send,errors,
    size:(width,height,s=2,mobile=true)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:s,mobile}),
    goto:async u=>{await send('Page.navigate',{url:u});await b.wait(900)},
    wait:ms=>new Promise(r=>setTimeout(r,ms)),
    eval:async e=>{const r=await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw Error(r.result.exceptionDetails.exception?.description||'eval');return r.result.result.value},
    shot:async(f,clip)=>{const r=await send('Page.captureScreenshot',{format:'png',...(clip?{clip:{scale:1,...clip}}:{})});fs.writeFileSync(f,Buffer.from(r.result.data,'base64'))},
    close:async()=>{await send('Browser.close').catch(()=>{});setTimeout(()=>{try{fs.rmSync(dir,{recursive:true,force:true})}catch{}},800)}};
  return b};
