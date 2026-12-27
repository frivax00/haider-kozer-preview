// Starts Home: the live showroom over its still picture (entrance.js), the sections that open over it
// (onepage.js), and the flat panorama where the browser has no WebGL or the showroom cannot be loaded.
const hero=document.querySelector('.hero'),journey=hero.parentElement,chapters=hero.querySelector('.chapters')
const places=[...chapters.querySelectorAll('hc-place')].map(p=>[[p.querySelector('h2').dataset.ar,p.querySelector('h2').dataset.en],p.dataset.href||p.querySelector('a').getAttribute('href')])
function flatPanorama(){
 const canvas=document.createElement('canvas')
 hcLang.name(canvas,'معرض Haider Kozer بانوراما','Haider Kozer panoramic showroom')
 hero.replaceChildren(canvas)
 hero.classList.remove('entrance','live')
 journey.classList.remove('walk')
 journey.append(chapters)
 const photo=new Image()
 let yaw=0, start=null
 canvas.tabIndex=0
 canvas.style.touchAction='pan-y'
 photo.onload=()=>{
  const ctx=canvas.getContext('2d')
  let width,height,span,frame
  function paint(){
   frame=0
   const x=(width-span)/2 + yaw*span, y=(height-span/2)/2
   ctx.imageSmoothingQuality='high'
   const left=x-Math.floor((x+span)/span)*span
   for(let i=left;i<width;i+=span)ctx.drawImage(photo,Math.round(i),Math.round(y),Math.ceil(span)+1,Math.ceil(span/2)+1)
  }
  function resize(){
   const ratio=Math.min(devicePixelRatio,2)
   if(!hero.clientWidth||!hero.clientHeight)return
   if(hero.clientHeight>hero.clientWidth*1.58)hero.style.setProperty('height',Math.round(hero.clientWidth*1.58)+'px','important')
   width=canvas.width=Math.round(hero.clientWidth*ratio)
   height=canvas.height=Math.round(hero.clientHeight*ratio)
   span=Math.max(height*2,width*1.14)
   paint()
  }
  function turn(dx){
   yaw=(yaw+dx)%1
   if(!frame)frame=requestAnimationFrame(paint)
  }
  new ResizeObserver(resize).observe(hero)
  resize()
  canvas.onpointerdown=e=>{start=e.clientX;canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{if(start===null)return;turn((e.clientX-start)*width/(span*hero.clientWidth));start=e.clientX}
  canvas.onlostpointercapture=()=>start=null
  canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){turn(e.key==='ArrowLeft'?.06:-.06);e.preventDefault()}if(e.key==='Home'){yaw=0;paint()}}
  canvas.ondblclick=()=>{yaw=0;paint()}
 }
 photo.src='haider-showroom.webp'
}
// The graphics card is woken once: this canvas and its context are the ones the showroom draws with (entrance.js).
const canvas=document.createElement('canvas'),context=(()=>{try{return canvas.getContext('webgl2',{alpha:true,depth:true,stencil:false,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'default',failIfMajorPerformanceCaveat:false})}catch{return null}})()
if(!context)flatPanorama()
else import('../home/entrance.js?v=b572e8c8b1').then(m=>m.default(hero,canvas,context)).catch(err=>{console.warn('3D entrance unavailable, showing the flat panorama',err);flatPanorama()})
import('../home/music.js?v=b572e8c8b1').then(m=>m.default()).catch(err=>console.warn('No music',err))
import('../home/onepage.js?v=b572e8c8b1').then(m=>m.default(hero,places)).catch(err=>console.warn('Sections open as separate pages',err))
