// 從使用者的原圖裁出六隻貓：去背、依連通區塊分貓、加白色貼紙邊
const {launch}=require('./cdp'),fs=require('fs');
(async()=>{const b=await launch();const src='data:image/webp;base64,'+fs.readFileSync('assets/cats-source.webp').toString('base64');
const out=await b.eval(`(async()=>{
 const im=new Image();im.src=${JSON.stringify(src)};await im.decode();
 const W=im.width,H=im.height,c=new OffscreenCanvas(W,H),g=c.getContext('2d');g.drawImage(im,0,0);
 const D=g.getImageData(0,0,W,H),d=D.data,N=W*H;
 const bg=[0,1,2].map(k=>{const a=[];for(let x=0;x<W;x++)a.push(d[(5*W+x)*4+k]);a.sort((p,q)=>p-q);return a[a.length>>1]});
 const diff=new Float32Array(N);for(let i=0;i<N;i++)diff[i]=Math.max(...[0,1,2].map(k=>bg[k]-d[i*4+k]),0);
 const ink=new Uint8Array(N);for(let i=0;i<N;i++)ink[i]=diff[i]>26?1:0;
 const mor=(m,r,v)=>{let o=m;for(let t=0;t<r;t++){const n=o.slice();for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(o[i]!=v&&(o[i-1]==v||o[i+1]==v||o[i-W]==v||o[i+W]==v))n[i]=v}o=n}return o};
 const wall=mor(ink,3,1),out=new Uint8Array(N),st=[];
 for(let x=0;x<W;x++)st.push(x,(H-1)*W+x);for(let y=0;y<H;y++)st.push(y*W,y*W+W-1);
 while(st.length){const i=st.pop();if(out[i]||wall[i])continue;out[i]=1;const x=i%W;if(x)st.push(i-1);if(x<W-1)st.push(i+1);if(i>=W)st.push(i-W);if(i<N-W)st.push(i+W)}
 const solid=mor(out,3,1).map(v=>v?0:1);
 const lab=new Int32Array(N),comps=[];
 for(let s=0;s<N;s++)if(solid[s]&&!lab[s]){const q=[s];lab[s]=comps.length+1;let n=0,sx=0,sy=0;while(q.length){const i=q.pop(),x=i%W,y=i/W|0;n++;sx+=x;sy+=y;for(const j of[i-1,i+1,i-W,i+W])if(j>=0&&j<N&&solid[j]&&!lab[j]){lab[j]=lab[s];q.push(j)}}comps.push({n,x:sx/n,y:sy/n})}
 const big=comps.map((c,i)=>({...c,i})).sort((a,b)=>b.n-a.n).slice(0,6);
 const grid=big.sort((a,b)=>(a.y>620)-(b.y>620)||a.x-b.x);
 const own=comps.map(c=>{if(c.n<25)return-1;let r=c.y>610?3:0,k=c.x<440?0:c.x<(r?800:855)?1:2;return r+k});
 grid.forEach((c,k)=>own[c.i]=k);
 const res=[];
 for(let k=0;k<6;k++){let x0=W,y0=H,x1=0,y1=0;const o=new ImageData(W,H);
  for(let i=0;i<N;i++)if(lab[i]&&own[lab[i]-1]==k){const x=i%W,y=i/W|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);for(let q=0;q<3;q++)o.data[i*4+q]=d[i*4+q];o.data[i*4+3]=255}
  const t=new OffscreenCanvas(W,H);t.getContext('2d').putImageData(o,0,0);
  const w=x1-x0+1,h=y1-y0+1,S=320,p=12,z=(S-2*p)/Math.max(w,h),f=new OffscreenCanvas(S,S),q=f.getContext('2d');q.imageSmoothingQuality='high';
  const dx=(S-w*z)/2,dy=(S-h*z)/2,m=new OffscreenCanvas(S,S),mq=m.getContext('2d');mq.drawImage(t,x0,y0,w,h,dx,dy,w*z,h*z);mq.globalCompositeOperation='source-in';mq.fillStyle='#fff';mq.fillRect(0,0,S,S);
  for(let a=0;a<32;a++)q.drawImage(m,Math.cos(a*Math.PI/16)*7,Math.sin(a*Math.PI/16)*7);
  q.drawImage(t,x0,y0,w,h,dx,dy,w*z,h*z);
  const bl=await f.convertToBlob({type:'image/webp',quality:.86}),u=new Uint8Array(await bl.arrayBuffer());let s='';u.forEach(v=>s+=String.fromCharCode(v));res.push(btoa(s))}
 return {res,big:grid,n:comps.length}})()`);
console.log(out.n,out.big);
const names=['tabby','white','tuxedo','siamese','blue','calico'];
out.res.forEach((r,i)=>{fs.writeFileSync(`assets/cat-${names[i]}.webp`,Buffer.from(r,'base64'));console.log(names[i],r.length)});
await b.send('Runtime.evaluate',{expression:`document.body.style='margin:0;background:#4b5a8a;display:grid;grid-template-columns:repeat(3,320px)';document.body.innerHTML=${JSON.stringify(out.res.map(r=>`<img src="data:image/webp;base64,${r}">`).join(''))}`});
await b.size(960,640,1,false);await b.wait(300);await b.shot('tools/cats-check.png');await b.close()})();
