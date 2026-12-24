const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)]
const view=$('.view'),screen=$('canvas'),ctx=screen.getContext('2d')
const W=1774,H=887,buffer=document.createElement('canvas')
buffer.width=W;buffer.height=H
const bc=buffer.getContext('2d',{willReadFrequently:true})
const scenes=[
 {x:546,side:562,end:1345,top:235,bottom:571,rise:41,drop:20,notch:'L597 553L596 495L563 489L561 470',floor:'M0 586L34 571L61 616L103 628L179 601L192 593L192 577L158 523L309 523L308 536L215 530L209 560L248 603L369 590L369 580L396 578L395 553L316 534L372 534L518 581L598 553L1346 552L1368 548L1369 515L1465 505L1465 533L1507 543L1688 596L1711 586L1774 595',start:0},
 {x:521,side:575,end:1311,top:252,bottom:584,rise:33,drop:13,floor:'M0 650L35 639L80 649L266 587L267 702L351 718L401 691L404 622L502 589L514 576L534 568L575 574L1311 568L1335 571L1428 554L1436 586L1465 586L1465 559L1506 555L1506 628L1589 639L1593 567L1703 570L1718 557L1774 571',start:1},
 {x:1270,side:500,end:1279,top:216,bottom:600,rise:46,drop:20,floor:'M0 716Q195 701 456 605L499 582L1280 580L1385 628L1514 606Q1558 722 1735 726L1774 719',start:2}
]
// Product data (categories, sizes, TEST products) is embedded by build.mjs from data/products.json.
const data=JSON.parse(document.getElementById('hc-data').textContent)
const category=id=>data.categories.find(c=>c.id===id)
// Choice slots: 0 porcelain wall, 1 porcelain floor, 2 ceramic wall.
const slotCats=[category('porcelain'),category('porcelain'),category('ceramic')]
const slotProducts=slotCats.map(c=>data.products.filter(p=>p.category===c.id))
let current=0,scene,base,mask,start=null,pan=0,tilt=0,zoom=1,ready=false
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
function draw(){
 if(!ready)return
 const w=screen.width,h=screen.height
 const scale=Math.max(h/840,w/1240,.001)*zoom
 const width=w/scale,height=h/scale
 const x=((pan-width/2)%W+W)%W,y=clamp(tilt-height/2,0,H-height)
 ctx.drawImage(buffer,x,y,width,height,0,0,w,h)
 if(x+width>W){
  const off=(W-x)*scale
  ctx.drawImage(buffer,0,y,x+width-W,height,Math.floor(off),0,Math.ceil(w-off),h)
 }
}
function resize(){
 const ratio=Math.min(devicePixelRatio,1.6)
 screen.width=Math.round(view.clientWidth*ratio);screen.height=Math.round(view.clientHeight*ratio)
 draw()
}
new ResizeObserver(resize).observe(view)
function focusRoom(){
 pan=active===1?(scene.side+scene.end)/2:scene.x;tilt=active===1?615:448;zoom=active===1?1.36:1;draw()
}
view.onpointerdown=e=>{start=[e.clientX,e.clientY,pan,tilt];view.setPointerCapture(e.pointerId)}
view.onpointermove=e=>{
 if(!start)return
 const scale=Math.max(view.clientHeight/840,view.clientWidth/1240)*zoom
 pan=start[2]+(start[0]-e.clientX)/scale
 tilt=clamp(start[3]+(start[1]-e.clientY)/scale,view.clientHeight/scale/2,H-view.clientHeight/scale/2)
 draw()
}
view.onlostpointercapture=()=>start=null
$('#reset').onclick=focusRoom
$('#left').onclick=()=>{pan-=W/8;draw()}
$('#right').onclick=()=>{pan+=W/8;draw()}
$('#plus').onclick=()=>{zoom=Math.min(zoom+.25,2.5);draw()}
$('#minus').onclick=()=>{zoom=Math.max(zoom-.25,1);draw()}
view.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();pan+=({ArrowLeft:-60,ArrowRight:60}[e.key]||0);tilt=clamp(tilt+({ArrowUp:-50,ArrowDown:50}[e.key]||0),0,H);draw()}}
function bounds(x){
 const u=2*(x-scene.side)/(scene.end-scene.side)-1
 return [scene.top+scene.rise*u*u+(current===1?8:current===0?-3:0)*u,scene.bottom-scene.drop*u*u]
}
function prepare(photo){
 bc.clearRect(0,0,W,H)
 bc.fillStyle='#f00'
 bc.fill(new Path2D(scene.floor+'L1774 887H0Z'))
 const path=new Path2D()
 for(let x=scene.side;x<=scene.end;x++)path.lineTo(x,bounds(x)[0])
 for(let x=scene.end;x>=scene.side;x--)path.lineTo(x,bounds(x)[1])
 if(scene.notch)path.addPath(new Path2D('M562 553H597V495L563 489Z'))
 bc.fillStyle='#0f0';bc.fill(path,'evenodd')
 if(current===0)bc.clearRect(562,491,35,63)
 if(current===1){
 bc.lineCap='round'
 for(const l of ['M409 590L401 712M480 602L488 725M471 602L477 682M505 607L515 692M514 572L522 675M529 565L542 652M406 621L506 630M405 674L482 685M483 680L506 662M1434 552L1425 617M1481 552L1486 626M1598 559L1591 649M1668 566L1681 658M1720 546L1729 640']){
 bc.save();bc.globalCompositeOperation='destination-out';bc.lineWidth=5;bc.stroke(new Path2D(l));bc.restore()
 }
 }
 mask=bc.getImageData(0,0,W,H).data
 bc.drawImage(photo,0,0,W,H)
 base=bc.getImageData(0,0,W,H)
}
function render(){
 if(!ready)return
 const frame=bc.createImageData(W,H),out=frame.data,src=base.data
 out.set(src)
 const wallSet=settings[wall],floorSet=settings[1]
 const wh=current===2?265:295
 const floorScale=wh/(scene.bottom-scene.top)
 for(let x=0;x<W;x++){
 const [top,low]=bounds(x),angle=(x-(scene.end+scene.side)/2)*Math.PI*2/W
 
 for(let y=200;y<H;y++){
 const i=(y*W+x)*4
 if(!mask[i+3])continue
 const vert=mask[i+1]>128,sel=vert?wallSet:floorSet
 const [l,w]=sel.size
 let u,v,aa
 if(vert){
 u=(x-scene.side)*floorScale;v=(low-y)*wh/(low-top);aa=.86
 }else{
 const dx=x-(scene.end+scene.side)/2
 const depth=195/Math.max(70,y-380)
 u=dx*floorScale*depth
 v=depth*330
 aa=Math.max(.66,depth*1.25)
 }
 const col=Math.floor(u/l),row=Math.floor(v/w),a=u-col*l,b=v-row*w
 const gap=Math.max(0,1-Math.min(a,l-a,b,w-b)/aa)
 const tx=(Math.floor(a*1.7)+((row*37+col*71)&95))%512,ty=(Math.floor(b*1.8)+((col*149+row*33)&255))%512
 const tex=textureOf(slotProducts[vert?wall:1][sel.tile]),ti=(ty*512+tx)*4
 const light=src[i+1]/(vert?191:179),reflection=Math.max(0,light-1)*.47
 const alpha=mask[i+3]/255
 for(let j=0;j<3;j++){
 const tint=(src[i+j]-src[i+1])*(vert?.23:.32)
 const value=(tex[ti+j]*(.17+.83*light)+tint)*(1-gap*.38)+reflection*125
 out[i+j]=src[i+j]*(1-alpha)+alpha*value
 }
 }
 }
 bc.putImageData(frame,0,0);draw()
}
function stone(rgb,seed){
 const c=document.createElement('canvas');c.width=c.height=512
 const ctx=c.getContext('2d'),im=ctx.createImageData(512,512)
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const g=Array.from({length:65536},()=>rand()-.5)
 const at=(x,y)=>g[(x&255)+256*(y&255)]
 function noise(x,y){
 const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
 return ((1-u)*at(a,b)+u*at(a+1,b))*(1-v)+((1-u)*at(a,b+1)+u*at(a+1,b+1))*v
 }
 for(let i=0;i<512*512;i++){
 const x=i%512,y=i>>9
 let n=0
 for(let k=1;k<160;k*=2)n+=noise(x*k/125,y*k/125)/Math.pow(k,.72)
 const vein=Math.abs(Math.sin(x*.015+y*.023+n*2.2))
 const tone=n*34+(rgb[0]>130?-1:1)*(42*Math.exp(-vein*33)+17*Math.exp(-vein*5))+(rand()-.5)*8
 for(let j=0;j<3;j++)im.data[i*4+j]=rgb[j]+tone
 im.data[i*4+3]=255
 }
 ctx.putImageData(im,0,0)
 return {pixels:im.data,url:c.toDataURL()}
}
// One texture per colour and seed: ceramic and porcelain share identical stones.
const stones=new Map()
function stoneOf(p){
 const key=p.rgb.join()+'/'+p.seed
 if(!stones.has(key))stones.set(key,stone(p.rgb,p.seed))
 return stones.get(key)
}
const textureOf=p=>stoneOf(p).pixels
data.products.forEach(stoneOf)

// Default choices per room are scene settings, not product data; they are checked against the data below.
const models=scenes.map((s,i)=>({active:i===2?2:0,wall:i===2?2:0,choices:[{size:i===1?[120,60]:[160,80],tile:i===1?2:0},{size:i===2?[60,60]:[80,80],tile:[1,0,3][i]},{size:[90,30],tile:0}]}))
let settings,active,wall
const press=(b,v)=>b.setAttribute('aria-pressed',String(v))
models.forEach((m,room)=>m.choices.forEach(({size,tile},slot)=>{
 const where='VR 360: الغرفة '+room+'، '+slotCats[slot].name+' '+(slot===1?'أرضي':'جداري')
 if(!slotCats[slot].groups.some(g=>g.sizes.some(s=>s[0]===size[0]&&s[1]===size[1])))console.warn(where+': المقاس الافتراضي '+size.join(' × ')+' غير موجود في data/products.json')
 if(!slotProducts[slot][tile])console.warn(where+': الخامة الافتراضية رقم '+(tile+1)+' غير موجودة في data/products.json')
}))
function update(){
 const {size,tile}=settings[active]
 if(active!==1)wall=active
 render()
 all('#material button').forEach((b,i)=>{press(b,i===Number(active===2));b.disabled=active===1&&!slotCats[i?2:0].surfaces.includes('floor')})
 all('#surface button').forEach((b,i)=>{press(b,i===Number(active===1));b.disabled=false})
 all('#samples button').forEach((b,i)=>press(b,i===tile))
 all('#sizes button').forEach(b=>press(b,b.textContent===size.join(' × ')))
 $('#code').textContent=slotProducts[active][tile]?.code||''
 $('.summary').innerHTML=slotCats[active].name+' '+(active===1?'أرضي':'جداري')+' · <bdi dir="ltr">'+size.join(' × ')+'</bdi> سم'
}
function select(i){
 active=i
 $('#sizes').replaceChildren()
 for(const {label,sizes} of slotCats[i].groups){
 const div=document.createElement('div')
 div.innerHTML='<div class="row">'+label+'</div><div class="grid '+(sizes.every(([l,w])=>l!==w)?'':'square')+'"></div>'
 for(const size of sizes){
 const b=document.createElement('button')
 b.dir='ltr';b.textContent=size.join(' × ')
 b.onclick=()=>{settings[active].size=size;update()}
 div.lastChild.append(b)
 }
 $('#sizes').append(div)
 }
 $('#samples').replaceChildren()
 slotProducts[i].forEach((p,n)=>{
 const b=document.createElement('button')
 b.innerHTML='<i></i>'+p.name
 b.querySelector('i').style.backgroundImage='url('+stoneOf(p).url+')'
 b.onclick=()=>{settings[active].tile=n;update()}
 $('#samples').append(b)
 })
 update()
}
all('#material button').forEach((b,i)=>b.onclick=()=>{if(b.disabled)return;if((active===2)!==Boolean(i)){select(i?2:0);focusRoom()}})
all('#surface button').forEach((b,i)=>b.onclick=()=>{select(i===1?1:wall);focusRoom()})
const photos=scenes.map((s,i)=>{const p=new Image();p.src='360-Export/scene'+i+'.webp';return p})
async function changeRoom(i){
 if(scene)Object.assign(models[current],{active,wall})
 current=i;scene=scenes[i];ready=false
 const loading=$('.loading');loading.hidden=false
 all('#rooms button').forEach((b,j)=>press(b,j===i))
 settings=models[i].choices;wall=models[i].wall
 select(models[i].active);focusRoom()
 try{
 await photos[i].decode()
 if(i!==current)return
 prepare(photos[i]);ready=true;resize();render();loading.hidden=true
 }catch(err){loading.textContent='تعذّر عرض الغرفة. أعد تحميل الصفحة.';console.error(err)}
}
all('#rooms button').forEach((b,i)=>b.onclick=()=>changeRoom(i))
changeRoom(0)

