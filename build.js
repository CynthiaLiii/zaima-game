// node build.js → 產出單一檔案 index.html
const VERSION='1.3.1'; // 每次推新版前改這裡，會顯示在開始畫面最下面
const fs=require('fs'),r=f=>fs.readFileSync(__dirname+'/'+f,'utf8'),b=f=>'data:image/webp;base64,'+fs.readFileSync(__dirname+'/assets/'+f).toString('base64');
const A={},DIM={boss:[420,420],morning:[480,600],night:[387,516],slide:[600,430],meme:[600,639],story:[360,560],ticket:[480,360],catphoto:[600,450]};
for(const k in DIM)A[k]=b(`img-${k}.webp`);['tabby','white','tuxedo','siamese','blue','calico'].forEach((n,i)=>A['cat'+i]=b(`cat-${n}.webp`));
const js=`'use strict';\nconst A=${JSON.stringify(A)},DIM=${JSON.stringify(DIM)},VERSION='${VERSION}',STATS=${r('src/stats.json')};\n`+r('src/events.js').replace(/^if\(typeof module.*$/m,'')+r('src/engine.js').replace(/^if\(typeof module.*$/m,'')+r('src/ui.js');
const out=r('src/index.html').replace('/*CSS*/',()=>r('src/style.css')).replace('/*JS*/',()=>js);
fs.writeFileSync(__dirname+'/index.html',out);console.log('index.html v'+VERSION,(out.length/1024|0)+'KB');

// 部署用：dist 只放遊戲那一頁
fs.mkdirSync('dist',{recursive:true});fs.copyFileSync('index.html','dist/index.html');
