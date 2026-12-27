// How a stone looks: used by the 3D rooms (3d/app.js) and the control panel (admin/), so both show the same.

// Marble from a colour and a number (seed), a square of 301 x 284 cm. size > 512 draws the same pattern at a
// higher resolution (coordinates are scaled back to the 512 grid), so the stone stays sharp up close.
export function stone(rgb,seed,size=512){
 const c=document.createElement('canvas');c.width=c.height=size
 const ctx=c.getContext('2d'),im=ctx.createImageData(size,size),step=512/size
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const g=Array.from({length:65536},()=>rand()-.5)
 const at=(x,y)=>g[(x&255)+256*(y&255)]
 function noise(x,y){
  const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
  return ((1-u)*at(a,b)+u*at(a+1,b))*(1-v)+((1-u)*at(a,b+1)+u*at(a+1,b+1))*v
 }
 for(let i=0;i<size*size;i++){
  const x=(i%size)*step,y=Math.floor(i/size)*step
  let n=0
  for(let k=1;k<160;k*=2)n+=noise(x*k/125,y*k/125)/Math.pow(k,.72)
  const vein=Math.abs(Math.sin(x*.015+y*.023+n*2.2))
  const tone=n*34+(rgb[0]>130?-1:1)*(42*Math.exp(-vein*33)+17*Math.exp(-vein*5))+(rand()-.5)*8
  for(let j=0;j<3;j++)im.data[i*4+j]=rgb[j]+tone
  im.data[i*4+3]=255
 }
 ctx.putImageData(im,0,0)
 return c
}
// A picture of a real stone at its real width in centimetres, mirrored on to fill the same square.
export function photo(img,width,size){
 const c=document.createElement('canvas');c.width=c.height=size
 const pen=c.getContext('2d'),w=width*1.7/512*size,h=width*img.height/img.width*1.8/512*size
 for(let j=0;j*h<size;j++)for(let i=0;i*w<size;i++){
  pen.setTransform(i%2?-1:1,0,0,j%2?-1:1,(i+i%2)*w,(j+j%2)*h);pen.drawImage(img,0,0,w+.5,h+.5)
 }
 return c
}
// The faces of a real tile, whole, side by side in one picture: every tile laid in the room takes one of them. size is
// [length, width] in centimetres; the pictures stand upright; most: how many pixels in all. Returns the canvas and how the faces are placed in it.
export function faces(imgs,[l,w],most){
 const n=Math.min(imgs.length,8),cols=l===w?Math.ceil(Math.sqrt(n)):n<4?n:Math.ceil(n/2),rows=Math.ceil(n/cols)
 const need=Math.max(...imgs.map(i=>i.height)),h=Math.round(Math.min(need,Math.sqrt(most*l/w/cols/rows),4096/rows,4096/cols*l/w)/4)*4,wide=Math.round(h*w/l/4)*4
 const c=document.createElement('canvas');c.width=cols*wide;c.height=rows*h
 const pen=c.getContext('2d')
 for(let i=0;i<n;i++){
  const img=imgs[i],k=Math.max(wide/img.width,h/img.height),sw=wide/k,sh=h/k
  pen.drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,i%cols*wide,Math.floor(i/cols)*h,wide,h)
 }
 return {canvas:c,cols,rows,n}
}
// The files of the pictures, once fetched, stay here (all of them together are a few MB), so no picture is asked for twice.
const kept=new Map()
function load(url,low){
 let k=kept.get(url);if(k)return k
 const stop=new AbortController();k={stop,busy:true};kept.set(url,k)
 k.file=(async()=>{
  for(let n=0;;n++)try{
   const r=await fetch(url,{signal:stop.signal,priority:low?'low':'auto'});if(!r.ok)throw new Error(r.status+' '+url)
   return await r.blob()
  }catch(err){if(n>1||stop.signal.aborted)throw err;await new Promise(go=>setTimeout(go,700*(n+1)))}
 })()
 k.file.then(()=>{k.busy=false},()=>{k.busy=false;if(kept.get(url)===k)kept.delete(url)})
 return k
}
// Another tile was chosen: only these files are still wanted, the line is theirs alone. The small ones go on, they are soon there.
let queue=[],turn=0
export function only(urls){
 queue=[];turn++
 for(const [url,k] of kept)if(k.busy&&!urls.includes(url)&&!url.includes('/small/')){kept.delete(url);k.stop.abort()}
}
// These may be wanted next: one after the other, while nothing else is on its way.
export async function ahead(urls){
 queue=urls.filter(u=>!kept.has(u));const mine=++turn
 while(turn===mine&&queue.length){
  const busy=[...kept.values()].filter(k=>k.busy)
  if(busy.length)await Promise.allSettled(busy.map(k=>k.file));else await load(queue.shift(),true).file.catch(()=>{})
 }
}
// Whether the visitor's line is one to fetch more than was asked for.
export const generous=()=>{const c=navigator.connection;return !(c&&(c.saveData||/2g/.test(c.effectiveType||'')))}
// A picture, ready to draw: decoded outside the script where the browser can, asked for again when the line breaks.
export async function picture(url){
 const b=await load(url).file
 if(window.createImageBitmap)return createImageBitmap(b)
 const img=new Image(),own=URL.createObjectURL(b);img.src=own;await img.decode();URL.revokeObjectURL(own);return img
}
// Something soon: put(small) if the whole one takes longer than a moment, then put(whole). Resolves with the first of
// them; done(false) when the whole one did not come.
export function soon(whole,small,put,done=()=>{}){
 return new Promise((go,no)=>{
  let came=false
  const late=setTimeout(()=>{if(!came)small?.().then(x=>{if(!came){put(x);go()}},()=>{})},45)
  whole.then(x=>{came=true;clearTimeout(late);put(x);done(true);go()},err=>{clearTimeout(late);done(false);if(!small)return no(err);small().then(x=>{put(x);go()},no)})
 })
}
// A small picture for a button that has none of its own, made one after the other so that the large ones are never all in memory.
const small=new Map();let last=Promise.resolve()
export function thumb(src,side=160){
 if(!small.has(src))small.set(src,last=last.catch(()=>{}).then(async()=>{
  const img=new Image();img.src=src;await img.decode()
  const c=document.createElement('canvas');c.width=c.height=side;const k=Math.max(side/img.naturalWidth,side/img.naturalHeight)
  c.getContext('2d').drawImage(img,0,0,img.naturalWidth*k,img.naturalHeight*k);img.src=''
  return c.toDataURL('image/jpeg',.86)
 }))
 return small.get(src)
}
