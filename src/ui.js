/* 介面 */
const $=q=>document.querySelector(q),esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const svg=(vb,s,c='')=>`<svg viewBox="${vb}" class="${c}" aria-hidden="true">${s}</svg>`;
const L='fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const FACE={boss:['老','#c0563f'],chen:['陳','#4a80b5'],kai:['凱','#c77a22'],bb:['寶','#c9587d'],mom:['媽','#8a63b5'],group:['群','#52657c'],delivery:['送','#2f8f68'],sys:['機','#3a4657'],mei:['美','#7a8a3a']};
const AV=Object.fromEntries(Object.entries(FACE).map(([k,[t,c]])=>[k,`<span class="av" style="--a:${c}" aria-hidden="true">${t}</span>`]));
const CATALT=['虎斑貓舉掌','白貓抱魚','賓士貓跳起','暹羅貓困惑','藍灰貓捧杯','三花貓伸懶腰'];
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let S=null,run=0,paused=false,rooms={},view='boss',cur=null,opts=null,snd=store.get('zm_snd',true),vib=store.get('zm_vib',true),skip=false,time='18:03';

/* 音效 */
let ac;const tone=(f,t=.12,d=0,ty='sine',v=.12,f2)=>{if(!snd)return;try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+d;o.type=ty;o.frequency.setValueAtTime(f,n);if(f2)o.frequency.exponentialRampToValueAtTime(f2,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+t)}catch{}};
const sfx={ding:()=>{tone(880,.16);tone(1175,.22,.1)},ring:()=>[0,.2,.4].forEach(d=>tone(700,.15,d,'square',.05)),pop:()=>tone(420,.09,0,'triangle',.16,700),meow:()=>{tone(620,.16,0,'sawtooth',.05,980);tone(980,.24,.15,'sawtooth',.05,520)},tick:()=>tone(1300,.04,0,'square',.04),end:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.25,i*.11))};
const buzz=p=>{if(vib&&navigator.vibrate&&navigator.userActivation?.hasBeenActive)navigator.vibrate(p)};

/* 可暫停、可跳過的等待 */
const wait=(ms,id,canSkip)=>new Promise(res=>{let t=0,l=performance.now();skip=false;const h=setInterval(()=>{const n=performance.now();if(!paused)t+=n-l;l=n;if(id!==run){clearInterval(h);return}if(t>=ms||canSkip&&skip){clearInterval(h);skip=false;res()}},40)});

const MT=[['sus','老闆疑心','linear-gradient(90deg,#e8836f,#c0392b)'],['slave','奴性值','linear-gradient(90deg,#bb9edc,#7d5bae)'],['free','自由時間','linear-gradient(90deg,#54c9a4,#1f9a78)']];
function meters(d){warn();const old=$('#meters').children.length;if(!old)$('#meters').innerHTML=MT.map(([k,n,c])=>`<div class="mt" id="m_${k}" style="--c:${c}"><div><span>${n}</span><em></em><b></b></div><i></i></div>`).join('');
  MT.forEach(([k],i)=>{const e=$('#m_'+k),v=Math.round(S?S[k]:{sus:15,slave:10,free:100}[k]);e.style.setProperty('--v',v+'%');e.querySelector('b').textContent=v;const x=d&&d[i];if(x){const m=e.querySelector('em');m.textContent=(x>0?'+':'−')+Math.abs(x);m.classList.add('on');clearTimeout(m.t);m.t=setTimeout(()=>m.classList.remove('on'),1900)}})}

/* 老闆未讀提醒：只描述現況 */
function warn(){const w=$('#warn'),n=S?S.streak:0;w.hidden=!n;if(!n)return;let c=n,un=0;for(let i=S.log.length-1;i>=0&&c>0;i--){const l=S.log[i],e=EVENTS.find(x=>x.id===l.id);if(!isBoss(e)||e.soft)continue;c--;if(l.k!=='read')un++}
  w.textContent=(un?`老闆未讀 ${un} 則`:`老闆 ${n} 則已讀沒回`)+`・連續 ${n} 次不理老闆`+(n>=3?'，他要去群組找你了':n===2?'，他已起疑':'')}

/* 聊天室 */
const wave=svg('0 0 74 20',`<path ${L} d="${[6,12,16,9,14,18,8,12,16,10,6,13,9,5].map((h,i)=>`M${3+i*5.200} ${10-h/2}v${h}`).join('')}"/>`);
function body(m){
  if(m.img)return`<img class="ph" src="${A[m.img]}" alt="${esc(m.alt||'')}" width="${DIM[m.img][0]}" height="${DIM[m.img][1]}">`;
  if(m.stk)return`<img class="sk" src="${A.boss}" alt="老闆傳的貼圖：辛苦了">`;
  if(m.cat!=null)return`<img class="sk" src="${A['cat'+m.cat]}" alt="貼圖：${CATALT[m.cat]}">`;
  if(m.voice)return`<div class="b"><div class="vo">${wave}${m.voice}</div><div class="vt">${esc(m.t)}</div></div>`;
  if(m.call)return`<div class="b fl">${svg('0 0 24 24',`<path ${L} d="M5 4h4l2 5-3 2q2 4 5 5l2-3 5 2v4q-9 2-13-5T5 4Z"/>`)}<b>${esc(m.call)}</b></div>`;
  if(m.file)return`<div class="b fl">${svg('0 0 24 24',`<path ${L} d="M5 3h9l5 5v13H5ZM14 3v5h5M8 13h8M8 17h6"/>`)}<div><b>${esc(m.file)}</b><small>${esc(m.sub)}</small></div></div>`;
  return`<div class="b">${esc(m.t)}</div>`}
const norm=(x,room,me)=>{let m=typeof x==='string'?{t:x}:{...x};if(m.me){m=typeof m.me==='string'?{t:m.me}:{...m.me};me=true}m.me=!!me;m.at=time;m.id=++norm.n;return m};norm.n=0;
const whoAv=(room,m)=>room==='group'?(m.from==='老闆'?AV.boss:m.from==='小陳'?AV.chen:AV.mei):AV[room];
function node(room,m,fresh){const e=document.createElement('div');e.dataset.id=m.id;
  if(m.sys){e.className='sy'+(m.cause?' cause':'');e.textContent=m.sys}
  else{e.className='m'+(m.me?' me':'');e.innerHTML=(m.me?'':m.first?whoAv(room,m):'<span class="sp"></span>')+`<div class="c">${m.first&&!m.me?`<span class="nm">${esc(m.from||WHO[room].n)}</span>`:''}${body(m)}</div>`+(m.rd?`<span class="st">${m.rd}</span>`:'');if(fresh&&(m.cat!=null||m.stk))e.querySelector('.sk').classList.add('new')}
  if(fresh)e.classList.add('new');return e}
const bottom=()=>{const b=$('#msgs');b.scrollTop=b.scrollHeight};
function push(room,x,me){const m=norm(x,room,me),r=rooms[room]=rooms[room]||{a:[],un:false};
  if(r.last!==time){r.last=time;const d={sys:'週五 '+time,dt:1,id:++norm.n};r.a.push(d);if(view===room)$('#msgs').append(node(room,d,true))}
  const p=r.a.at(-1);m.first=!p||!!p.sys||p.me!==m.me||p.from!==m.from;r.a.push(m);
  if(view===room){$('#msgs').append(node(room,m,true));bottom()}else{r.un=true;if(view==='list')paint()}nav();return m}
function paint(){const b=$('#msgs');
  if(view==='list'){b.innerHTML=Object.keys(rooms).map(k=>{const l=rooms[k].a.filter(m=>!m.dt).at(-1);return`<button class="li" data-r="${k}">${AV[k]}<div><b>${WHO[k].n}</b><p>${l?(l.me?'你：':'')+esc(l.cat!=null?'傳送了貼圖':preText(l)):''}</p></div>${rooms[k].un?'<u></u>':''}</button>`}).join('');b.scrollTop=0;nav();return}
  const r=rooms[view];b.replaceChildren(...(r?r.a.map(m=>node(view,m)):[]));if(r)r.un=false;nav();bottom()}
function nav(){const un=Object.keys(rooms).some(k=>rooms[k].un&&k!==view),l=view==='list';
  $('#head').innerHTML=(l?'<span style="width:10px"></span>':`<button id="back" class="${un?'dot':''}" aria-label="所有聊天室">‹</button>${AV[view]}`)+`<div><span id="rname">${l?'所有聊天室':WHO[view].n}</span><small>${l?'點進去翻看紀錄':view==='group'?'公司群組':view==='sys'?'系統通知':view==='delivery'?'外送中':'在線上'}</small></div>${l?'':`<span id="rtag">${view==='group'?'群組':view==='sys'?'系統':'私訊'}</span>`}`;
  const k=$('#back');if(k)k.onclick=()=>open('list')}
function open(room){view=room;if(room!=='list')rooms[room]=rooms[room]||{a:[],un:false};paint();choiceUI()}
function mark(room,ms,rd){ms.forEach(m=>{if(!m.sys&&!m.me)m.rd=rd});if(view===room)ms.forEach(m=>{const e=$(`#msgs [data-id="${m.id}"]`);if(e&&m.rd)e.replaceWith(node(room,m))})}
async function typing(room,ms,id){let e;if(view===room&&room!=='sys'){e=document.createElement('div');e.className='m';e.innerHTML=(room==='group'?'<span class="sp"></span>':AV[room])+'<div class="b ty"><i></i><i></i><i></i></div>';$('#msgs').append(e);bottom()}await wait(ms,id,true);e&&e.remove()}

const preText=m=>typeof m==='string'?m:m.img?'傳送了一張照片':m.stk?'傳送了貼圖':m.voice?`語音訊息 ${m.voice}`:m.file?m.file:m.call?m.call:m.sys?m.sys:m.t?(m.from?m.from+'：':'')+m.t:'';
async function banner(who,text,id,call){const b=$('#banner');b.innerHTML=`${AV[who]}<div><b>${WHO[who].n}<time>${time}</time></b><p>${esc(text)}</p></div>`;b.classList.add('on');call?sfx.ring():sfx.ding();buzz(call?[200,90,200]:[70,50,70]);skip=false;await wait(1700,id,true);b.classList.remove('on')}

/* 選項與倒數 */
function choiceUI(){const c=$('#choice');if(!opts){c.innerHTML='';return}
  if(view!==cur){c.innerHTML=`<div id="tm"><span>決定時間 <b></b> 秒</span><i></i></div><button class="back">回到${WHO[cur].n}的聊天室</button>`;c.querySelector('.back').onclick=()=>open(cur)}
  else{c.innerHTML='<div id="tm"><span>決定時間 <b></b> 秒</span><i></i></div><div class="os">'+opts.list.map((x,i)=>`<button class="op" data-i="${i}">${esc(x.label)}</button>`).join('')+'</div>';c.querySelectorAll('.op').forEach(b=>b.onclick=()=>opts&&opts.pick(+b.dataset.i))}
  drawT();bottom()}
function drawT(){const e=$('#tm');if(!e||!opts)return;const left=Math.max(0,8000-opts.t);e.querySelector('i').style.setProperty('--p',left/8000);e.querySelector('b').textContent=(left/1000).toFixed(1)}
const ask=(list,id)=>new Promise(res=>{let l=performance.now(),sec=8;opts={list,t:0,pick:null};const h=setInterval(()=>{if(id!==run){clearInterval(h);return}const n=performance.now();if(!paused)opts.t+=n-l;l=n;drawT();const s=Math.ceil((8000-opts.t)/1000);if(s<sec){sec=s;if(s<=3&&s>0)sfx.tick()}if(opts.t>=8000)fin('timeout')},50);const fin=v=>{clearInterval(h);opts=null;res(v)};opts.pick=fin;choiceUI()});

const OUTRO={come:['boss','我在你家門口了，燈是亮的'],fake:['boss','我請總機打去你家了，大家很擔心'],betray:['boss','原來整晚都是你的貓在上班'],slave:['boss','下週起你的手機費公司出，記得開機'],gone:['sys',sys('行事曆：本週末已被佔用')]};
async function start(){
  const id=++run;paused=false;S=newGame();rooms={};view='boss';cur=null;opts=null;time=TIMES[0];$('#start').hidden=$('#result').hidden=$('#pause').hidden=true;$('#msgs').replaceChildren();document.querySelectorAll('.mt em').forEach(e=>{e.textContent='';e.classList.remove('on')});meters();nav();choiceUI();
  while(!S.over&&!S.done){
    const p=nextEvent(S),ev=p.ev,room=ev.who;time=p.time;$('#clock').textContent=time;cur=room;
    if(p.also)p.also.forEach(a=>a.msgs.forEach(m=>push(a.room,m)));
    if(p.forced){await banner('group','老闆：'+p.forced.t,id);open('group');push('group',p.forced);await wait(1500,id,true)}
    await banner(room,ev.preview&&!(typeof p.msgs[0]==='string'&&p.msgs[0]!==ev.msgs[0])?ev.preview:preText(p.msgs[0]),id,ev.call);
    open(room);
    const got=[];
    for(let k=0;k<p.msgs.length;k++){const raw=p.msgs[k];if(k)raw.sys||raw.me?await wait(500,id,true):await typing(room,560,id);
      if(raw.sys&&raw.sys.includes('已收回')){await wait(1900,id);const gone=got.splice(-2);rooms[room].a=rooms[room].a.filter(m=>!gone.includes(m));if(view===room)paint()}
      const m=push(room,raw);if(!m.sys&&!m.me)got.push(m);if(k)raw.me?sfx.meow():sfx.pop()}
    if(p.cause){await wait(500,id,true);push(room,{sys:p.cause,cause:1});meters(p.d);await wait(900,id,true)}
    if(room!=='sys')mark(room,got.slice(-1),'未讀');
    if(S.over){await wait(1200,id,true);break}
    const a=answer(S,await ask(p.opts,id));
    choiceUI();if(view!==room)open(room);
    if(a.op.kind!=='ignore'&&room!=='sys')mark(room,got.slice(-1),'已讀');
    a.send.forEach(x=>{const m=push(room,x,!x.sys);if(!m.sys)m.rd=null;if(x.cat!=null)sfx.meow();else sfx.pop()});
    if(a.timeout){push(room,{sys:'倒數歸零，視為裝死'});buzz(120)}
    meters(a.d);
    if(a.react.length)await wait(450,id,true);
    for(const x of a.react){x.sys?await wait(400,id,true):await typing(room,620,id);push(room,x);sfx.pop()}
    for(const n of a.notes){await wait(300,id,true);push(room,{sys:n,cause:1})}
    await wait(a.react.length?1900:1300,id,true)}
  if(S.over){const[r,m]=OUTRO[S.over];cur=r;await banner(r,preText(m),id);open(r);push(r,m);await wait(1700,id,true)}
  showResult()}

/* 結算 */
const rankOf=p=>p>=10?'N':p>=5?'R':p>=2?'SR':p>=1?'SSR':'UR',pct=p=>p<1?'不到 1%':'約 '+Math.round(p)+'%';
let R=null;
function report(){const k=ending(S),q=roast(S),got=new Set(store.get('zm_ends',[])),fresh=!got.has(k);got.add(k);store.set('zm_ends',[...got]);const ep=STATS.ending[k]||.1,rp=STATS.rank[q.rank]||.1;
  const[[,v1],[k2,v2]]=q.order,subt=(q.close?'合體副稱號：':'副稱號：')+q.sub+(q.close?`（${METRICS[k2]} ${v2}，${v1===v2?'同分':`只差 ${v1-v2} 分`}）`:`（${METRICS[k2]} ${v2}）`);
  const nap=k==='fake'&&S.flags.caught;
  return{k,fresh,subt,name:ENDINGS[k][0],tag:nap?'限動出賣了你':TAG[k][0],desc:nap?'你說睡了，限動瀏覽名單說你沒睡。老闆選擇相信限動。':ENDINGS[k][1],er:rankOf(ep),ep:pct(ep),q,rp:pct(rp),roles:roles(S,q.m),n:[...got].filter(x=>ENDINGS[x]).length,time:TIMES[S.slot],stat:`疑心 ${Math.round(S.sus)}　奴性 ${Math.round(S.slave)}　自由 ${Math.round(S.free)}`}}
const TAG={sss:['傳說結局','已讀\n大師'],slave:['緊急聯絡人','奴性\n滿級'],gone:['明天九點，公司見','週末\n蒸發'],fake:['翻車結局','假死\n失敗'],betray:['證據確鑿','貓的\n背叛'],come:['驚悚結局','老闆\n到府'],meeting:['週一結局','週一\n約談'],bb:['救援結局','寶貝\n救援'],mom:['長輩結局','法力\n無邊'],batt:['斷電結局','電量\n5%'],tie:['貓咪結局','貓圖\n外交'],group:['社死結局','已讀\n11'],mahjong:['把柄結局','胡了\n一把'],guilty:['心虛結局','自由\n心虛'],chen:['義氣結局','隊友\n擋刀'],catreply:['貓咪結局','貓\n代回'],normal:['日常結局','勉強\n下班']};
const counts=()=>{const n=(...k)=>S.log.filter(l=>k.includes(l.k)).length;return[['秒回',n('comply')],['已讀不回',n('read')],['裝死',n('ignore','timeout')],['貓貼圖',n('cat')],['假裝睡了',n('sleep')]]};
const eyes=()=>R.roles.map(([a,b])=>`<div><b>${a}眼中</b><span>${b}</span></div>`).join('');
const mbar=()=>MT.map(([k,n,c])=>`<div class="mt" style="--c:${c};--v:${Math.round(S[k])}%"><div><span>${n}</span><b>${Math.round(S[k])}</b></div><i></i></div>`).join('');
function showResult(){R=report();sfx.end();const q=R.q,sl=TAG[R.k][1],tg=R.tag;
  $('#result').innerHTML=`<div id="card"><div class="ch"><span>員工評鑑卡</span><span>撐到<b>${R.time}</b></span></div>
  <div class="et">${tg}<span class="pl ${R.er}">結局稀有度 ${R.er}・估計${R.ep}</span></div>
  <div class="e2"><div><h2>${R.name}</h2><p>${R.desc}</p></div><div class="sl" aria-hidden="true">${sl}</div></div>
  <div class="ro"><div class="h"><span>角色銳評</span><span class="pl">銳評稀有度 ${q.rank}${q.rank==='UR'?' 傳說':''}・估計${R.rp}</span></div><h3>${q.title}</h3><p>${q.line}</p><div class="s">${R.subt}</div></div>
  <div class="ms">${mbar()}</div>
  <div class="h4">指標分析（最高分決定銳評）</div>
  <div class="bs2">${q.order.map(([k,v],i)=>`<div class="br ${i?'':'hi'}"><div><span>${METRICS[k]}</span><b>${v}</b></div><i style="--v:${v}%"></i></div>`).join('')}<button class="eb">五個人眼中的你 ›</button></div>
  <div class="ey">${eyes()}</div>
  <div class="ct">${counts().map(([a,b])=>`<div><b>${b}</b>${a}</div>`).join('')}</div>
  <div class="nw">${R.fresh?'新結局！':''}已收集結局 ${R.n} / 17</div></div>
  <p class="hint">評鑑卡圖片準備中</p>
  <div class="ac"><button class="btn" id="again">再玩一次</button><button class="btn g" id="cp">複製連結</button></div>
  <a class="tip" href="${TIP_URL}" target="_blank" rel="noopener">贊助一杯珍奶</a>`;
  $('#result').hidden=false;fit();$('#again').onclick=start;$('#cp').onclick=copy;saveLayer();$('.eb').onclick=()=>modal('五個人眼中的你',R.roles.map(([a,b])=>`<div class="co"><b>${a}</b><span>${b}</span></div>`).join(''))}
function fit(){const c=$('#card');if(!c||$('#result').hidden)return;c.style.zoom=1;const r=$('#result'),cs=getComputedStyle(r),h=r.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-$('.ac').offsetHeight-$('.tip').offsetHeight-$('.hint').offsetHeight-3;let z=1;while(c.offsetHeight*z>h&&z>.6){z-=.02;c.style.zoom=z}}
let tt;const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),1800)};
/* 分享用連結：放在一般網址就用當下網址；從本機檔案或內嵌頁開啟時用線上版 */
const GAME_URL='https://claude.ai/artifact/1HbF6fKuFywwkc1arBD814',TIP_URL='https://cococat-game.bobaboba.me';
const shareURL=()=>/^https?:$/.test(location.protocol)&&window.top===window?location.href.split('#')[0]:GAME_URL;
async function copy(){const t=shareURL();let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch{}a.remove()}ok?toast('已複製連結'):modal('複製連結',`<p>瀏覽器不讓我自動複製，請長按選取：</p><p class="lk">${esc(t)}</p>`)}
async function makePNG(){const W=1080,c=document.createElement('canvas');c.width=W;c.height=1760;const g=c.getContext('2d'),F='"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif',ink='#17202e',mu='#5f6b7a',red='#c0392b',q=R.q,X=90,E=990,sl=TAG[R.k][1],tg=R.tag;
  const T=(t,x,y,s,w=700,col=ink,al='left')=>{g.font=`${w} ${s}px ${F}`;g.fillStyle=col;g.textAlign=al;g.fillText(t,x,y);return g.measureText(t).width};
  const wrap=(t,x,y,s,w,mw,lh,col)=>{g.font=`${w} ${s}px ${F}`;let l='';for(const ch of t){if(g.measureText(l+ch).width>mw&&!'，。、！？」）'.includes(ch)){T(l,x,y,s,w,col);y+=lh;l=''}l+=ch}T(l,x,y,s,w,col);return y+lh};
  const rr=(x,y,w,h,r,f)=>{g.fillStyle=f;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
  const bar=(x,y,w,h,v,a,b)=>{rr(x,y,w,h,h/2,'#dfe4ea');if(v>0){const k=g.createLinearGradient(x,0,x+w*v/100,0);k.addColorStop(0,a);k.addColorStop(1,b);rr(x,y,Math.max(h,w*v/100),h,h/2,k)}};
  const pill=(t,x,y,bg,col,right)=>{g.font=`700 26px ${F}`;const w=g.measureText(t).width+40;if(right)x-=w;rr(x,y-31,w,44,22,bg);T(t,x+20,y,26,700,col)};
  const dash=y=>{g.strokeStyle='#cdd3da';g.lineWidth=2;g.setLineDash([8,7]);g.beginPath();g.moveTo(X,y);g.lineTo(E,y);g.stroke();g.setLineDash([])};
  g.font=`600 34px ${F}`;const two=g.measureText(q.line).width>820,H=two?1750:1700;c.height=H;g.fillStyle='#17263b';g.fillRect(0,0,W,H);g.save();g.beginPath();g.roundRect(40,40,1000,H-80,38);g.clip();g.fillStyle='#fffdf6';g.fillRect(40,40,1000,H-80);for(let x=40,i=0;x<1040;x+=74,i++){g.fillStyle=i%2?'#f5a833':red;g.fillRect(x,40,50,18)}g.restore();
  T('《在嗎？》員工評鑑卡',X,118,30,700,mu);const tw=T(R.time,E,122,52,800,ink,'right');T('撐到',E-tw-14,120,28,700,mu,'right');
  const a=T(tg,X,190,32,800,red);pill(`結局稀有度 ${R.er}・估計${R.ep}`,X+a+22,190,/S?SR|UR/.test(R.er)&&R.er!=='SR'?'#fbe0dc':R.er==='SR'?'#ebe2f8':'#e6eef7',/^(SSR|UR)$/.test(R.er)?'#8d2116':R.er==='SR'?'#4b2f7d':'#26476c');
  let fs=62;g.font=`900 ${fs}px ${F}`;while(g.measureText(R.name).width>700){fs-=2;g.font=`900 ${fs}px ${F}`}T(R.name,X,268,fs,900);let y=wrap(R.desc,X,322,31,500,690,45,'#4a5563');
  g.save();g.translate(895,265);g.rotate(.16);g.strokeStyle=red;g.lineWidth=6;g.beginPath();g.arc(0,0,82,0,7);g.stroke();sl.split('\n').forEach((t,i)=>T(t,0,-6+i*44,36,800,red,'center'));g.restore();
  y=Math.max(y,390)-12;g.font=`600 34px ${F}`;const bh=two?300:254;rr(X-15,y,930,bh,30,'#17263b');T('角色銳評',X+20,y+54,29,800,'#f7bd5c');pill(`銳評稀有度 ${q.rank}${q.rank==='UR'?' 傳說':''}・估計${R.rp}`,E-14,y+54,'#f7b440','#2b1a00',1);
  T(q.title,X+20,y+118,52,900,'#fff');wrap(q.line,X+20,y+168,34,600,820,46,'#fff');let s2=31;g.font=`800 ${s2}px ${F}`;while(g.measureText(R.subt).width>860){s2--;g.font=`800 ${s2}px ${F}`}T(R.subt,X+20,y+bh-28,s2,800,'#ffd58a');
  y+=bh+52;[['sus','老闆疑心','#e8836f',red],['slave','奴性值','#bb9edc','#7d5bae'],['free','自由時間','#54c9a4','#1f9a78']].forEach(([k,n,a,b],i)=>{const x=X+i*310,v=Math.round(S[k]);T(n,x,y,30);T(v,x+280,y,30,800,ink,'right');bar(x,y+14,280,20,v,a,b)});
  y+=92;T('指標分析（最高分決定銳評）',X,y,28,800,mu);y+=48;q.order.forEach(([k,v],i)=>{const x=X+i%2*465,yy=y+(i>>1)*72;T(METRICS[k],x,yy,31,i?700:900,i?ink:red);T(v,x+435,yy,31,800,red,'right');bar(x,yy+13,435,i?14:18,v,'#fbb544',i?'#d9822b':red)});
  y+=5*72-8;dash(y);y+=46;R.roles.forEach(([a,b])=>{T(a+'眼中',X,y,29,800);T(b,X+175,y,29,500);y+=44});y-=16;dash(y);
  y+=58;counts().forEach(([a,b],i)=>{const x=X+90+i*180;T(b,x,y,42,800,ink,'center');T(a,x,y+40,27,500,mu,'center')});
  rr(X,H-128,900,54,16,'#fff4d9');T(`已收集結局 ${R.n} / 17`,540,H-91,30,800,'#744d00','center');
  return new Promise(r=>c.toBlob(r,'image/png'))}
/* 把評鑑卡圖片透明地疊在卡片上：長按（或右鍵）存到的就是這張圖 */
async function saveLayer(){const c=$('#card'),h=$('.hint');try{const b=await makePNG(),url=await new Promise((r,x)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=x;f.readAsDataURL(b)});if(!c.isConnected)return;const im=new Image();im.className='sv';im.alt='員工評鑑卡圖片';im.src=url;await im.decode();c.append(im);h.textContent=matchMedia('(hover:hover) and (pointer:fine)').matches?'在評鑑卡上按右鍵，可以另存圖片':'長按評鑑卡，可以保存圖片'}catch{h.textContent='截圖就能保存評鑑卡'}}

/* 彈窗、暫停、開始畫面 */
const RULES=`<h3>你的目標</h3><p>從 18:03 撐到 23:59，週末還在你手上。工作做得好不好，不是今晚的重點。</p>
<h3>三條數值</h3><ul><li><b>老闆疑心</b>：不理老闆、在群組裝不在、假睡穿幫會上升。只有跟老闆有關的事才會動它；別人幫你講話或告密時，畫面會寫明原因。</li><li><b>奴性值</b>：答應老闆的工作要求才會上升。回媽媽、回寶貝不算。</li><li><b>自由時間</b>：接工作、焦慮、爛攤子都會吃掉它。</li></ul>
<h3>真急還是假急</h3><p>看內容，不要看語氣。有人正在等、今晚就截止，是真急，裝死很痛。說「不急」、講下週的事，是假急，秒回只是在送出週末。</p>
<h3>同一招會用爛</h3><ul><li>一直不理：未讀越堆越多，疑心越漲越快。連續 3 次，老闆會去群組 @ 你，裝死和已讀的選項也會消失。</li><li>一直秒回：你會變成客服，工作越來越多。</li><li>一直裝睡：老闆會查你的瀏覽紀錄。</li><li>一直傳貓：貓會出賣你。</li><li>一直說週一：那就週一會議室見。</li></ul>
<h3>其他人</h3><p>小陳、阿凱、寶貝、媽媽都記得你怎麼對他們。對他們好，危急時可能有人救你；冷落他們，也有後果。</p>
<h3>倒數</h3><p>每則 8 秒，歸零算裝死。「不點開」會留在未讀，「已讀不回」對方看得到。點左上角的 ‹ 可以翻看所有聊天室，翻看時倒數照走。暫停或打開這個視窗，倒數會停。想快一點，點聊天畫面可以跳過等待。</p>
<h3>提前結算</h3><p>疑心到 100、奴性到 100，或自由時間歸零，今晚就提前結束。</p>
<h3>結局與評鑑</h3><p>共 17 種結局。先看今晚有沒有發生特別的事（被貓出賣、有人救你、你手上有老闆的把柄），再看三條數值和撐到幾點。</p><p>評鑑看九個指標，每個 0 到 100 分，依你遇到的機會次數換算。最高分決定主稱號，第二高是副稱號，差距不到 5 分就合體。貓貼圖會看出動了幾種貓；長輩圖、寶貝、小陳真的救到你，也會加分。提前結算最高 94 分。</p><p>稀有度：N 不到 50 分、R 50 起、SR 70 起、SSR 85 起、UR 95 起、88 分以上又合體，或罕見組合。比例由電腦模擬估計，不是真實玩家統計。</p>`;
let was=false;
function modal(title,html){was=paused;paused=true;const m=$('#modal');m.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="${title}"><header><h2>${title}</h2><button class="x" aria-label="關閉">×</button></header><div class="bd">${html}</div></div>`;m.hidden=false;const close=()=>{m.hidden=true;paused=was};m.querySelector('.x').onclick=close;m.onclick=e=>{if(e.target===m)close()};m.querySelector('.x').focus()}
const rule=()=>modal('判定方式？',RULES);
function book(){const g=new Set(store.get('zm_ends',[]));modal(`結局收集 ${[...g].filter(x=>ENDINGS[x]).length}/17`,Object.entries(ENDINGS).map(([k,[n]])=>{const p=STATS.ending[k]||.1;return`<div class="co ${g.has(k)?'':'no'}"><b>${g.has(k)?n:'？？？'}</b><span>${rankOf(p)}　估計${pct(p)}</span></div>`}).join(''))}
function setPause(v){if(!S||S.done&&!$('#result').hidden||!$('#start').hidden||!$('#result').hidden)return;paused=v;$('#pause').hidden=!v}
function home(){run++;S=null;opts=null;paused=false;$('#pause').hidden=$('#result').hidden=true;$('#start').hidden=false;drawStart()}
function drawStart(){const n=store.get('zm_ends',[]).filter(x=>ENDINGS[x]).length;$('#start').innerHTML=`<div class="d">星期五　下班了</div><div class="t">18:03</div><button class="n" id="nt">${AV.boss}<div><b>老闆<time>現在</time></b>在嗎？</div></button><h1>《在嗎？》</h1><h2>已讀老闆生存遊戲</h2><img src="${A.cat4}" alt="捧著馬克杯的藍灰貓"><p>撐到 23:59，守住週末。每一招都有代價，沒有標準答案。</p><div class="bs"><button class="btn" id="go">開始裝忙</button><button class="btn g" id="ru">判定方式？</button><button class="btn g" id="bk">結局 ${n}/17</button></div><small class="ver">v${VERSION}</small>`;$('#go').onclick=$('#nt').onclick=start;$('#ru').onclick=rule;$('#bk').onclick=book}
const icons=()=>{$('#bSnd').textContent='音效'+(snd?'開':'關');const v=$('#bVib');if(v)v.textContent='震動'+(vib?'開':'關')};
$('#bSnd').onclick=()=>{snd=!snd;store.set('zm_snd',snd);icons();sfx.pop()};
$('#bRule').onclick=rule;$('#bPause').onclick=()=>setPause(true);
$('#pause').innerHTML=`<img src="${A.cat5}" alt="伸懶腰的三花貓"><h2>暫停中</h2><p>老闆不會等你，但倒數會。</p><button class="btn" id="rs">繼續</button><button class="btn g" id="bVib"></button><button class="btn g" id="hm">回到開始畫面</button>`;
icons();$('#bVib').onclick=()=>{vib=!vib;store.set('zm_vib',vib);icons();if(vib&&!navigator.vibrate)toast('此裝置不支援震動');buzz(60)};
$('#rs').onclick=()=>setPause(false);$('#hm').onclick=home;
$('#msgs').onclick=e=>{const b=e.target.closest('.li');b?open(b.dataset.r):skip=true};$('#banner').onclick=()=>skip=true;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('#modal').hidden)setPause(true)});
addEventListener('resize',()=>{fit();bottom()});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('#modal').hidden)$('#modal .x').click();else setPause(!paused)}else if(opts&&!paused&&view===cur&&/^[1-4]$/.test(e.key)&&opts.list[e.key-1])opts.pick(e.key-1)});
meters();nav();drawStart();
