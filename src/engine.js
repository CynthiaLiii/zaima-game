/* 規則引擎：純邏輯、不碰畫面，模擬與正式遊戲共用同一份 */
const clamp=(v,a=0,b=100)=>Math.max(a,Math.min(b,v));
const pickR=(rng,a)=>a[Math.floor(rng()*a.length)];
// 老闆與群組訊息的預設數值 [疑心,奴性,自由]，R 真急 / F 假急 / N 普通
const FX={
  comply:{R:[-10,7,-6],F:[-7,14,-15],N:[-8,11,-11]},
  excuse:{R:[2,0,-4],F:[-2,0,-3],N:[-2,0,-3]},
  bound:{R:[9,1,-3],F:[-1,2,-3],N:[1,0,-3]},
  read:{R:[17,0,0],F:[6,0,0],N:[8,0,0]},
  ignore:{R:[21,0,0],F:[7,0,0],N:[10,0,0]},
  cat:{R:[11,0,0],F:[1,0,0],N:[2,0,0]},
  sleep:{R:[12,0,1],F:[-4,0,2],N:[-4,0,2]},act:{R:[0,0,0],F:[0,0,0],N:[0,0,0]}};
const isBoss=ev=>ev.who==='boss'||!!ev.boss;

function newGame(rng=Math.random){
  const s={rng,sus:15,slave:10,free:100,slot:-1,seen:{},flags:{},rel:{chen:[],kai:[],bb:[],mom:[],delivery:[]},
    streak:0,unread:0,sold:0,catKinds:{},lastK:{},comply:0,bounds:0,cats:0,catsBoss:0,sleeps:0,sleepSlot:-9,dodges:{read:0,ignore:0,timeout:0},
    log:[],m:{},over:null,lastWho:'boss',pend:null};
  // 三層條件：至少互動 n 次，且平均好感在門檻之上(dir=-1)或之下(dir=1)
  s.relOf=(w,t,dir)=>{const a=s.rel[w];if(a.length<(w==='chen'&&dir<0?2:1))return false;const v=a.reduce((x,y)=>x+y,0)/a.length;return dir>0?v<=t:v>=t};
  const catAt=pickR(rng,[5,8,9]),free=[1,2,3,4,5,6,8,9,11,12,13].filter(i=>i!==catAt);
  const bossAt=new Set([2,4,pickR(rng,free.filter(i=>i>=5&&i<=9)),12]);
  s.plan=TIMES.map((_,i)=>i===0?'open':i===7?(rng()<.5?'callreal':'callfake'):i===10?'atall':i===14?'finale':i===catAt?'catstep':bossAt.has(i)?'boss':'other');
  return s}

function choose(s,i){ // 依時段、條件與角色平衡抽事件
  const p=s.plan[i];if(p!=='boss'&&p!=='other')return EVENTS.find(e=>e.id===p);
  const boss=p==='boss';
  let c=EVENTS.filter(e=>!e.fixed&&!s.seen[e.id]&&isBoss(e)===boss&&i>=e.at[0]&&i<=e.at[1]&&(!e.cond||e.cond(s)));
  if(boss){
    const real=EVENTS.some(e=>e.urg==='R'&&!e.fixed&&s.seen[e.id]);
    const hot=c.filter(e=>e.pr);if(hot.length&&(real||i<12))return hot.sort((a,b)=>b.pr-a.pr)[0];
    if(!real&&(i>=6||s.rng()<.15)){const r=c.filter(e=>e.urg==='R');if(r.length)return pickR(s.rng,r)}
  }else{
    // 媽媽、寶貝、小陳每局至少一次，時段快過期就先排
    const need=['mom','bb','chen'].filter(w=>!EVENTS.some(e=>e.who===w&&s.seen[e.id])),left=s.plan.filter((x,k)=>k>=i&&x==='other').length;
    if(need.length&&need.length>=left-(i>=8?1:0)){const n=c.filter(e=>need.includes(e.who));const m=n.filter(e=>e.who==='mom');if(n.length)return pickR(s.rng,i>=9&&m.length?m:n)}
    const hot=c.filter(e=>e.pr&&e.who!==s.lastWho);if(hot.length&&s.rng()<.85)return hot.sort((a,b)=>b.pr-a.pr||s.rng()-.5)[0];
  }
  const w=c.map(e=>{let v=e.w||1;if(!boss){const n=(s.rel[e.who]||[]).length;if(e.who===s.lastWho)v*=.15;if(n>=3)v*=.2;else if(n===0&&e.who!=='sys')v*=1.7}return v});
  let r=s.rng()*w.reduce((a,b)=>a+b,0);for(let k=0;k<c.length;k++)if((r-=w[k])<=0)return c[k];
  return c[c.length-1]||EVENTS.find(e=>!e.fixed&&!s.seen[e.id]&&!e.cond&&isBoss(e)===boss)}

function finaleOpts(s){
  const a=[o('還沒，老闆您說','comply',{f:-14,r:['那我們開個小會']}),o('準備睡了，週一見，週末愉快','bound',{r:['好，週末愉快']})],sp=[];
  if(s.flags.momcard)sp.push(o('（轉傳媽媽的晚安圖）','act',{s:[{img:'night',alt:'長輩圖：晚安，心安好睡好夢'}],x:-12,flag:'momwin',r:['哇，這張好','我傳給我太太','晚安']}));
  if(s.flags.witness)sp.push(o('老闆，今晚麻將手氣好嗎','act',{x:-10,flag:'mahjong',r:['………','週末愉快，下週不用交週報']}));
  if(s.flags.nobatt)sp.push(o('手機又快沒電了，週一聊','act',{x:-4,flag:'battwin',r:['你那支手機該換了','好，週一說']}));
  if(sp.length<2)sp.push(CAT({flag:'catfinal',r:['好，貓晚安']}));
  if(sp.length<2)sp.push(IGN({r:[]}));else if(sp.length>2)sp.length=2;
  if(sp.length===2&&sp.every(x=>x.kind!=='ignore')&&s.rng()<.5)a.splice(1,0);
  return[...a,...sp]}

function nextEvent(s){
  const i=++s.slot,ev=choose(s,i);s.seen[ev.id]=1;
  let opts=(ev.id==='finale'?finaleOpts(s):ev.opts).slice(),msgs=((ev.alt&&ev.alt(s))||ev.msgs).slice(),forced=null;
  const res={ev,time:TIMES[i],d:[0,0,0],cause:null};
  if(isBoss(ev)&&s.streak>=3){ // 連三次不理：老闆改去群組點名，裝死與已讀消失
    forced={from:'老闆',t:pickR(s.rng,['@你 私訊看一下，大家都看到你在線了','@你 怎麼都沒回，有人知道狀況嗎？'])};
    opts=opts.filter(x=>!isDodge(x.kind));opts.push(o('抱歉剛看到，手機放著充電','excuse',{r:['好，看到就好']}));
  }
  if(ev.who==='boss'&&!ev.fixed&&!ev.cond&&typeof msgs[0]==='string'||ev.id==='slide'){
    if(s.flags.rescue&&!s.flags.feverSaid){msgs.unshift(OPENERS.fever);s.flags.feverSaid=1}
    else if(s.justSlept){msgs.unshift(OPENERS.caughtSleep)}
    }
  if(isBoss(ev))s.justSlept=0; // 只接在裝睡後的第一則
  if(ev.arrive){res.d=apply(s,[ev.arrive.x,0,0]);res.cause=ev.arrive.cause}
  if(ev.flagOn)s.flags[ev.flagOn]=1;
  Object.assign(res,{opts,msgs,forced,also:ev.also||null});
  s.pend=res;checkOver(s);return res}

function apply(s,[x,v,f]){const a=[s.sus,s.slave,s.free];s.sus=clamp(s.sus+x);s.slave=clamp(s.slave+v);s.free=clamp(s.free+f);return[Math.round(s.sus-a[0]),Math.round(s.slave-a[1]),Math.round(s.free-a[2])]}
const add=(s,k,v,w=1)=>(s.m[k]=s.m[k]||[]).push([v,w]);

function answer(s,idx){ // idx = 選項序號，或 'timeout'
  const {ev,opts,forced}=s.pend,timeout=idx==='timeout',b=isBoss(ev);
  let op=timeout?(opts.find(x=>x.kind==='ignore')||opts.find(x=>x.kind==='read')||IGN({g:0})):opts[idx];
  if(timeout)op={...op,label:'（倒數歸零，裝死）',kind:'ignore',r:op.kind==='ignore'?op.r:null,s:op.kind==='ignore'?op.s:null,flag:ev.id==='atall'?'groupmiss':null,x:op.kind==='read'&&op.x!=null?op.x+1:op.x};
  const k=op.kind,U=ev.urg||'N',base=b?FX[k][U]:[0,0,0],notes=[];
  let x=op.x??base[0],v=op.v??base[1],f=op.f??base[2];
  let send=op.s?op.s.slice():(isDodge(k)?[]:k==='cat'?[{cat:Math.floor(s.rng()*6)}]:[op.label]);
  let react=(op.r||[]).slice();
  if(b){
    if(isDodge(k)&&!ev.soft){
      s.streak++;s.unread++;s.dodges[timeout?'timeout':k]++;
      x+=Math.round(2.2*Math.pow(s.streak-1,1.5));           // 疑心非線性加速
      f-=Math.round(1.5*s.unread+(timeout?1:0));               // 未讀越堆越多，焦慮吃自由
      if(forced){x+=9;notes.push('你在群組被公開點名後還是沒回')}
      if(timeout)react.push('？');
      else if(!react.length&&k==='ignore'&&s.streak>1)react.push(POOL.ign[(s.streak-2)%3]);
    }else if(!isDodge(k)){s.streak=0}
    if(k==='comply'){s.comply++;if(s.comply>=3){v+=5;f-=9}}
    else if(k!=='cat'&&k!=='act')s.comply=Math.max(0,s.comply-1);
    if(k==='bound'){s.bounds++;if(s.bounds>=5){x+=5*(s.bounds-4);if(s.bounds===5)react.push('你今天很常說「週一」')}}
    if(k==='cat'){s.catsBoss++;if(op.x==null)x+=Math.round(s.rng()*4-2);if(s.catsBoss>=3)x+=4*(s.catsBoss-2);if(!react.length)react=[POOL.cat[s.catsBoss%4]]}
    if(k==='sleep'){s.sleeps++;x+=[0,0,9,16,24][Math.min(4,s.sleeps)];s.sleepSlot=s.slot;s.justSlept=1;if(s.sleeps>=2)react=['你今晚睡了好幾次'];else if(!react.length)react=[s.slot<8?POOL.sleepEarly[s.slot%2]:POOL.sleepLate[s.slot%2]]}
    else if(s.sleepSlot===s.slot-1||s.sleepSlot===s.slot-2){if(['comply','cat'].includes(k)&&!s.flags.woke){x+=4;s.flags.woke=1;react.push('等等，你不是睡了？')}}
  }
  if(k==='cat')s.cats++;
  [].concat(op.flag||[]).forEach(x=>s.flags[x]=1);
  send.forEach(x=>{if(x.cat!=null)s.catKinds[x.cat]=1});
  if(op.cause)notes.push(op.cause);
  const d=apply(s,[x,v,f]);
  score(s,ev,op,k,timeout);
  if(s.rel[ev.who])s.rel[ev.who].push(op.g??0);
  s.lastK[ev.who]=k;if(op.sell)s.sold++;
  if(op.sell&&ev.who!=='chen')s.rel.chen.push(0);
  s.lastWho=ev.who;s.log.push({id:ev.id,k:timeout?'timeout':k,label:op.label});
  if(ev.id==='finale')s.done=1;
  s.pend=null;checkOver(s);
  return{op,send,react,d,notes,timeout,over:s.over}}

function score(s,ev,op,k,timeout){ // 每次機會記一筆 0~1，之後依機會數正規化
  const b=isBoss(ev),has=t=>ev.opts.some(x=>x.kind===t)||op.kind===t;
  if(b&&ev.id!=='wrongroom')add(s,'niuma',{comply:1,excuse:.5,bound:.22,cat:.05}[k]||0);
  if(ev.who!=='sys'&&(has('read')||has('ignore')))add(s,'zhuang',k==='ignore'?1:k==='read'?.9:0);
  if(ev.who==='mom')add(s,'xiao',op.g??0);
  if(ev.who==='bb')add(s,'lian',op.g??0);
  if(ev.who==='chen'||ev.who==='kai')add(s,'yiqi',op.sell?0:op.g??0);
  if(ev.opts.some(x=>x.sell))add(s,'mai',op.sell?1:0);
  if(has('cat'))add(s,'tie',k==='cat'?1:0);
  if(has('sleep'))add(s,'jia',k==='sleep'?1:0);
  if(ev.urg)add(s,'pan'+ev.urg,ev.urg==='R'?(k==='comply'?1:op.ok??(k==='bound'?.45:0)):(k==='comply'?0:k==='excuse'?.6:timeout?.6:1))}

const METRICS={niuma:'牛馬指數',zhuang:'裝死功力',xiao:'孝心值',lian:'戀愛腦',yiqi:'義氣值',mai:'賣隊友指數',tie:'貼圖外交',jia:'假睡演技',pan:'真假急判斷力'};
// 校正曲線 [k 收縮強度, 原始比例→分數節點]；機會少的角色收縮較強，兩三次互動衝不到 95
const CAL={
  niuma:[.4,[[0,0],[.3,18],[.6,55],[.78,86],[.88,93],[.96,97],[1,100]]],
  zhuang:[.5,[[0,0],[.3,42],[.42,60],[.55,74],[.7,90],[.84,95],[.95,98],[1,100]]],
  xiao:[.9,[[0,0],[.3,22],[.5,46],[.69,76],[.765,91],[.82,96],[1,100]]],
  lian:[.9,[[0,0],[.3,22],[.5,46],[.69,76],[.765,91],[.82,96],[1,100]]],
  yiqi:[.9,[[0,0],[.3,16],[.55,40],[.72,68],[.8,90],[.88,95],[1,99]]],
  mai:[.7,[[0,0],[.25,32],[.45,60],[.65,80],[.8,94],[.86,98],[1,100]]],
  tie:[1,[[0,0],[.15,15],[.35,46],[.5,65],[.68,84],[.8,92],[.9,96],[1,100]]],
  jia:[.7,[[0,0],[.25,40],[.45,64],[.65,82],[.8,95],[1,100]]],
  pan:[0,[[0,0],[.5,15],[.65,36],[.8,56],[.9,75],[.97,90],[1,96]]]};
const curve=(p,v)=>{for(let i=1;i<p.length;i++)if(v<=p[i][0])return p[i-1][1]+(v-p[i-1][0])/(p[i][0]-p[i-1][0])*(p[i][1]-p[i-1][1]);return p[p.length-1][1]};
function metrics(s){const out={};
  for(const k in METRICS){const [kk,c]=CAL[k];let r;
    if(k==='pan'){const g=q=>{const a=s.m['pan'+q]||[];return(a.reduce((t,[v])=>t+v,0)+.45)/(a.length+1)};const n=(s.m.panR||[]).length+(s.m.panF||[]).length;r=n?(g('R')+g('F'))/2*(1/.89):0;r=Math.min(1,r)}
    else{const a=s.m[k]||[];r=a.length?a.reduce((t,[v])=>t+v,0)/(a.length+kk*(a.length<5?1:.4)):0}
    out[k]=Math.min(s.over?94:100,Math.round(clamp(curve(c,r))))} // 提前結算的局封頂 94，UR 要撐到 23:59
  // 劇情加成：真的派上用場才加分
  const cap=s.over?94:100,up=(k,n)=>out[k]=Math.min(cap,out[k]+n);
  if(s.flags.momwin)up('xiao',8);if(s.flags.hero)up('lian',6);if(s.flags.shield||s.flags.cover)up('yiqi',5);
  if(s.cats)out.tie=Math.min(cap,Math.round(out.tie*.88+Object.keys(s.catKinds).length*2.4)); // 出動的貓越多種越高
  if(s.flags.caught)out.jia=Math.round(out.jia*.85);
  return out}

const LADDER={
 niuma:[['好用的牛馬','老闆的訊息還沒送達，你的靈魂已經打卡上班。'],['二十四小時客服','便利商店都想跟你請教怎麼不打烊。'],['老闆的左右手臂膀','老闆週末出門只帶兩樣東西：錢包，和你。']],
 zhuang:[['已讀幽靈','訊息進了你的手機，就像履歷進了人資信箱。'],['訊號永遠不好的員工','住在市中心，訊號卻像在深山修行。'],['人間蒸發大師','戶政事務所打來問，要不要順便幫你除戶。']],
 xiao:[['孝子','媽媽的長輩圖一到，你回得比加薪通知還快。'],['長輩圖秒回員','蓮花還沒載完，你的「媽早安」已經送達。'],['孝感動天本人','二十四孝本來有留位子，是你自己客氣。']],
 lian:[['寶貝優先','寶貝的訊息先回，老闆的先晾著。'],['戀愛腦本腦','醫生打開你的腦，裡面只有寶貝跟一隻貓。'],['工作只是副業的人','正職是談戀愛，上班只是為了付約會的錢。']],
 yiqi:[['義氣相挺','朋友有難你會到，還會順便買飲料。'],['朋友的行動電源','自己只剩 5%，還問朋友要不要先充。'],['刀插滿還在笑','關公看到你，默默把位子讓出來。']],
 mai:[['賣隊友','同事在前面擋刀，你在後面幫忙遞刀，還問要不要磨利一點。'],['甩鍋高手','鍋子飛出去的弧線，體育老師都想打分數。'],['隊友期貨交易所','小陳還沒出事，你已經先把他賣到明年三月。']],
 tie:[['貼圖外交官','話說不出口的時候，你派貓去談。'],['用貓治國的人','你不用文字溝通，你用貓治國。'],['貓咪聯合國秘書長','各國開會吵成一團，你丟一張貓，全場鼓掌通過。']],
 jia:[['假睡演員','你的呼吸聲有演技，可惜手指還在滑。'],['奧斯卡最佳睡臉','打呼有層次，翻身有劇情，評審起立鼓掌。'],['假睡演技派宗師','躺下就入戲，連貓都過來確認你有沒有呼吸。']],
 pan:[['還算清醒的社畜','老闆說不急，你真的就不急，這是天賦。'],['老闆話術破解者','老闆說「不急」，你聽到的是「下週」。'],['急件真偽鑑定國寶','老闆還在「輸入中」，你已經判定可以週一再說。']]};
const DOING={niuma:'秒回老闆',zhuang:'裝死',xiao:'收長輩圖',lian:'哄寶貝',yiqi:'救朋友',mai:'賣隊友',tie:'丟貓圖',jia:'打呼',pan:'看穿老闆'};
// 罕見組合：平常不會同時高分的兩件事
const RARECOMBO=[['niuma','zhuang',52],['yiqi','mai',52],['jia','niuma',50],['jia','tie',70],['mai','xiao',80]];
function roast(s){
  const m=metrics(s),r=Object.entries(m).sort((a,b)=>b[1]-a[1]),[k1,v1]=r[0],[k2,v2]=r[1];
  const t=v=>v>=90?2:v>=70?1:0,L=LADDER[k1][t(v1)],combo=RARECOMBO.find(([a,b,n])=>m[a]>=n&&m[b]>=n);
  const rank=v1>=95||v1>=88&&v1-v2<5&&!s.over||combo&&v1>=70?'UR':v1>=85?'SSR':v1>=70?'SR':v1>=50?'R':'N',close=v1-v2<5;
  return{m,order:r,key:k1,tier:t(v1),score:v1,title:(v1<50?'見習・':'')+L[0],line:L[1],rank,combo:!!combo,close,
    sub:close?`邊${DOING[k1]}邊${DOING[k2]}的狠人`:(v2<50?'見習・':'')+LADDER[k2][t(v2)][0]}}

const ENDINGS={
 sss:['SSS・已讀不回大師','該回的回了，不該回的一個字都沒浪費。週末完整到貨。'],
 slave:['奴性滿級','老闆還沒開口，你已經說好。公司緊急聯絡人那欄，現在寫你。'],
 gone:['週末蒸發','你的週末被切成三十個「順便」。明天九點，公司見。'],
 fake:['假死失敗','你裝死裝得太久，老闆請總機打來確認喪假天數。'],
 betray:['被貓出賣','貓貼圖一張接一張，老闆終於算出你整晚都在線。'],
 come:['老闆自己來了','門鈴響了。貓眼裡是一包滷味，和老闆的笑容。'],
 meeting:['週一會議室見','你守住了今晚，但週一 08:30 有一張椅子刻著你的名字。'],
 bb:['被寶貝拯救','寶貝拿走你的手機，也拿回你的週末。'],
 mom:['媽媽的長輩圖之力','兩隻兔子說晚安，老闆看完就去睡了。長輩圖是有法力的。'],
 batt:['手機沒電大法','5% 的電，換來 100% 的理由。'],
 tie:['貼圖外交官','整晚沒說幾個字，但貓替你談成了停火協議。'],
 group:['群組唯一沒回的人','已讀 11，回覆 10。大家都知道剩誰。'],
 mahjong:['老闆傳錯群組','那一圈麻將成了你的護身符。下週不用交週報。'],
 guilty:['自由但心虛','週末是你的，但手機每震一下你就心臟漏一拍。'],
 chen:['同事替你擋刀','小陳收了尾，你收了週末。這輩子欠他一個大杯微糖。'],
 catreply:['貓咪代回覆','貓的七秒語音，成了你今晚最誠懇的一次工作回報。'],
 normal:['低空飛過','有下班，但沒完全下班。你撐到了 23:59，靈魂還卡在打卡鐘。']};
function checkOver(s){if(s.over)return;
  if(s.slave>=100)s.over='slave';else if(s.free<=0)s.over='gone';
  else if(s.sus>=100)s.over=s.flags.betray&&s.catsBoss>=3?'betray':(s.sleeps>=2||s.dodges.ignore+s.dodges.timeout>s.dodges.read&&s.dodges.read<2)?'fake':'come'}
function ending(s){
  if(s.over)return s.over;const F=s.flags,m=metrics(s),dodged=s.dodges.read+s.dodges.ignore+s.dodges.timeout,last=s.log[s.log.length-1],a=s.rel.chen;
  if(s.slave>=75)return'slave';if(s.free<=18)return'gone';
  if(F.betray&&s.cats>=5&&s.sus>=30)return'betray';
  if(F.caught&&s.sus>=55)return'fake';
  if(s.sus<=40&&s.slave<=42&&s.free>=58&&m.pan>=72&&s.dodges.read>=1&&!F.groupmiss&&!F.caught&&!F.betray)return'sss';
  if(s.sus>=82||s.sus>=50&&isDodge(last.k))return'come'; // 最後還在裝死，老闆直接上門
  if(F.mahjong)return'mahjong';if(F.momwin)return'mom';if(F.battwin)return'batt';
  if(F.groupmiss&&s.sus>=40)return'group';
  if(s.bounds>=6||s.sus>=62||F.meeting&&s.sus>=34)return'meeting';
  if(F.hero)return'bb';if(F.shield||F.cover&&a.reduce((x,y)=>x+y,0)/a.length>=.65)return'chen';
  if(F.catreply&&F.catfinal)return'catreply';
  if(s.cats>=3&&Object.keys(s.catKinds).length>=3&&s.slave<60)return'tie';
  if(s.free>=52&&s.slave<50&&dodged>=1)return'guilty';
  return'normal'}

function roles(s,m){const avg=w=>{const a=s.rel[w];return a&&a.length?a.reduce((x,y)=>x+y,0)/a.length:null},t=v=>v==null?3:v>=.7?0:v>=.35?1:2;
  const boss=s.slave>=60?'不用講完就會去做的人':s.sus>=60?'通訊錄裡最大的懸案':s.sus<=25?'挑不出毛病，有點不甘心':'有回，但總覺得哪裡怪怪的';
  const T={chen:['可以把備份檔交給他的人','會罩我，但要先問價錢','我背上這把刀的主人'],
    kai:['一輩子的好咖','十次約，來三次，算有來','失聯人口，警察說只是已讀','今晚沒聊到，先幫你留位子'],
    bb:['世界第一，貓第二','人在客廳，魂在公司','排序輸給週一才要的簡報'],
    mom:['我的驕傲，相簿管理員','忙歸忙，還知道回','已經請里長去看過了']};
  return[['老闆',boss],['小陳',T.chen[t(avg('chen'))]||'今晚沒聊到'],['阿凱',T.kai[t(avg('kai'))]],['寶貝',T.bb[t(avg('bb'))]||(m.niuma>50?'有對象嗎？有，叫公司':'今晚還沒說到話')],['媽媽',T.mom[t(avg('mom'))]||'還沒傳到圖，先幫你留著']]}
if(typeof module!=='undefined')module.exports={newGame,nextEvent,answer,ending,metrics,roast,roles,ENDINGS,LADDER,METRICS,isBoss,CAL};
