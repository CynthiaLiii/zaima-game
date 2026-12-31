// 使用者提供的圖：assets/source → assets/img-*.webp（老闆貼圖去白底、補白色貼紙邊）
const {launch}=require('./cdp'),fs=require('fs');(async()=>{const b=await launch(),dim={};
for(const[k,W,cut]of[['boss',420,1],['morning',480,0],['meme',600,0],['night',387,0]]){const ext=fs.existsSync(`assets/source/${k}.png`)?'png':'webp',src=`data:image/${ext};base64,`+fs.readFileSync(`assets/source/${k}.${ext}`).toString('base64');
 const r=await b.eval(`(async()=>{const im=new Image();im.src=${JSON.stringify(src)};await im.decode();const w=im.width,h=im.height,c=new OffscreenCanvas(w,h),g=c.getContext('2d');g.drawImage(im,0,0);let H=Math.round(${W}*h/w);const f=new OffscreenCanvas(${W},H),q=f.getContext('2d');q.imageSmoothingQuality='high';
 if(${cut}){const D=g.getImageData(0,0,w,h),d=D.data,seen=new Uint8Array(w*h),st=[];for(let x=0;x<w;x++)st.push(x,(h-1)*w+x);for(let y=0;y<h;y++)st.push(y*w,y*w+w-1);
  while(st.length){const i=st.pop();if(seen[i])continue;const a=Math.min(d[i*4],d[i*4+1],d[i*4+2]),z=Math.max(d[i*4],d[i*4+1],d[i*4+2]);if(a<222||z-a>12)continue;seen[i]=1;d[i*4+3]=0;const x=i%w;if(x)st.push(i-1);if(x<w-1)st.push(i+1);if(i>=w)st.push(i-w);if(i<w*(h-1))st.push(i+w)}
  g.putImageData(D,0,0);const p=9,s=${W}-2*p,m=new OffscreenCanvas(${W},H),mq=m.getContext('2d');mq.drawImage(c,p,p,s,H-2*p);mq.globalCompositeOperation='source-in';mq.fillStyle='#fff';mq.fillRect(0,0,${W},H);for(let a=0;a<32;a++)q.drawImage(m,Math.cos(a*Math.PI/16)*7,Math.sin(a*Math.PI/16)*7);q.drawImage(c,p,p,s,H-2*p)}
 else q.drawImage(im,0,0,${W},H);
 const u=new Uint8Array(await(await f.convertToBlob({type:'image/webp',quality:.85})).arrayBuffer());let s='';u.forEach(v=>s+=String.fromCharCode(v));return{b:btoa(s),H}})()`);
 fs.writeFileSync(`assets/img-${k}.webp`,Buffer.from(r.b,'base64'));dim[k]=[W,r.H];console.log(k,W+'x'+r.H,(r.b.length/1365|0)+'KB')}
let t=fs.readFileSync('build.js','utf8');for(const k in dim)t=t.replace(new RegExp(k+':\\[\\d+,\\d+\\]'),`${k}:[${dim[k]}]`);fs.writeFileSync('build.js',t);await b.close()})();
