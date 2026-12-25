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
 const pen=c.getContext('2d'),w=width*1.7/512*size,h=width*img.naturalHeight/img.naturalWidth*1.8/512*size
 for(let j=0;j*h<size;j++)for(let i=0;i*w<size;i++){
  pen.setTransform(i%2?-1:1,0,0,j%2?-1:1,(i+i%2)*w,(j+j%2)*h);pen.drawImage(img,0,0,w+.5,h+.5)
 }
 return c
}
