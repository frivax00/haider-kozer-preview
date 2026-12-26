// "شوف المقاسات" on Home: a porcelain tile and a ceramic tile float over the showroom, which
// stays behind them, blurred. Choosing one brings it forward with its sizes, and the tile takes
// the shape of the size chosen. Loaded by onepage.js on the first click. Without WebGL the tiles
// are flat pictures with the same names and sizes.

import {light,ratio} from './../quality.js?v=30c76fb672'
import {stone,photo} from './../stone.js?v=30c76fb672'
const KINDS=[{"id":"porcelain","name":"بورسلين","en":"Porcelain","surfaces":["wall","floor"],"sizes":[[40,40],[60,60],[80,80],[100,100],[120,120],[120,20],[120,60],[160,60],[180,60],[240,60],[120,80],[160,80],[180,80],[240,80]]},{"id":"ceramic","name":"سيراميك","en":"Ceramic","surfaces":["wall"],"sizes":[[60,30],[90,30]]}]      // [{id,name,en,surfaces,sizes}] from data/products.json (build.mjs)
const LOOK={
 // code: the product of the 3D room with the same colour, while it exists (the room shows it: chosenTile).
 porcelain:{stone:'cream',code:'TEST-P01',first:'120x60',gain:1,rough:.16,coat:.5},
 ceramic:{stone:'emerald',code:'TEST-C03',first:'60x30',gain:1.7,rough:.3,coat:1,body:[.50,.27,.16]}      // glaze over fired clay
}
// A type added in the control panel (admin/) shows its own first colour (k.look), drawn or from its picture.
KINDS.forEach(k=>{
 const s=LOOK[k.id]??={gain:1,rough:.15,coat:.6},all=k.sizes.map(s=>s.join('x'))
 if(!all.includes(s.first))s.first=all[Math.floor(all.length/2)]
})
async function ownStone({rgb,seed,image,imageWidth},size){
 if(image)try{const img=new Image();img.src=new URL('../stones/'+image,import.meta.url).href;await img.decode();return photo(img,imageWidth,size)}catch{console.warn('picture missing',image)}
 return stone(rgb,seed,size)
}
const count=n=>[n===1?'مقاس واحد':n===2?'مقاسان':n<11?n+' مقاسات':n+' مقاسًا',n===1?'1 size':n+' sizes']
// Where it goes: the type, or this size alone where it is set apart.
const on=(k,size)=>{
 const alone=k.only?.[size.join('x')],where=alone?[alone]:k.surfaces
 return where.length>1?[k.name+' للجدران والأرضيات',k.en+' for walls and floors']:where[0]==='wall'?[k.name+' للجدران فقط',k.en+' for walls only']:[k.name+' للأرضيات فقط',k.en+' for floors only']
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),damp=(a,b,s,dt)=>b+(a-b)*Math.exp(-s*dt)
const text=([l,w])=>'<bdi dir="ltr">'+l+' × '+w+'</bdi>'

export default async function tiles({onclose}){
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 const small=light
 const box=document.createElement('section')
 box.className='tileShow'
 box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');hcLang.name(box,'المقاسات','Sizes')
 box.innerHTML='<canvas aria-hidden="true"></canvas><h2'+hcLang.text('اختر خامتك','Choose your material')+'</h2>'
  +KINDS.map((k,i)=>'<button type="button" class="tileName" data-kind="'+i+'"><b'+hcLang.text(k.name,k.en)+'</b><small'+hcLang.text(...count(k.sizes.length))+'</small></button>').join('')
  +'<hc-sizes class="tileSizes"><hc-kinds role="group"'+hcLang.label('الخامة','Material')+'>'+KINDS.map((k,i)=>'<button type="button" data-kind="'+i+'"'+hcLang.text(k.name,k.en)+'</button>').join('')+'</hc-kinds><p class="tileNow" aria-live="polite"></p><p class="tileOn"></p><menu></menu><a href="/3d"'+hcLang.text('جرّبه داخل الصالة','Try it in the room')+'</a></hc-sizes>'
  +'<button type="button" class="tileClose"><b aria-hidden="true">×</b> <span'+hcLang.text('رجوع للمعرض','Back to the showroom')+'</span></button>'
 const canvas=box.querySelector('canvas'),names=[...box.querySelectorAll('.tileName')],side=box.querySelector('.tileSizes'),list=box.querySelector('menu')
 // The same dialog with plain pictures: no floating, everything else works.
 function flat(){
  let chosen=-1,open=false,now=''
  box.classList.add('flat');canvas.remove()
  const pics=KINDS.map((k,i)=>{const d=document.createElement('i'),own=LOOK[k.id].stone;names[i].prepend(d)
   if(own)d.style.backgroundImage="url('"+new URL('room/'+own+'-s.webp',import.meta.url)+"')";else ownStone(k.look,512).then(c=>{d.style.backgroundImage='url('+c.toDataURL('image/jpeg',.85)+')';if(chosen===i)big.style.backgroundImage=d.style.backgroundImage})
   return d})
  const big=document.createElement('i');big.className='flatBig';box.prepend(big)
  const size=s=>{
   now=s.join('x')
   list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.size===s.join('x'))))
   box.querySelector('.tileNow').innerHTML=text(s)+' <small'+hcLang.text('سم','cm')+'</small>';big.style.aspectRatio=s[1]+'/'+s[0];hcLang.put(box.querySelector('.tileOn'),...on(KINDS[chosen],s))
  }
  const choose=i=>{
   chosen=i;box.classList.toggle('chosen',i>=0);side.inert=i<0;names.forEach(n=>n.inert=i>=0)
   if(i<0)return
   const k=KINDS[i];big.style.backgroundImage=pics[i].style.backgroundImage
   side.querySelectorAll('hc-kinds button').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)))
   list.innerHTML=k.sizes.map(s=>'<button type="button" data-size="'+s.join('x')+'">'+text(s)+'</button>').join('')
   size(LOOK[k.id].first.split('x').map(Number))
  }
  box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.className==='tileClose')onclose();else if(b.dataset.kind)choose(+b.dataset.kind);else if(b.dataset.size)size(b.dataset.size.split('x').map(Number))})
  return {box,get open(){return open},get chosen(){return chosen},get tile(){return chosen<0?null:{type:KINDS[chosen].id,size:now,code:LOOK[KINDS[chosen].id].code}},show(n=-1){open=true;choose(n);document.body.append(box);(n<0?names[0]:side.querySelector('hc-kinds button[aria-pressed=true]')).focus({preventScroll:true})},back(){if(chosen<0)return false;choose(-1);return true},hide(){open=false;box.remove()}}
 }
 let THREE,renderer
 try{THREE=await import('../3d/vendor/three/build/three.module.js');renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true})}
 catch(err){console.warn('Tiles shown flat',err);return flat()}
 renderer.setPixelRatio(ratio(2))
 renderer.toneMapping=THREE.ACESFilmicToneMapping
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.1,30)
 camera.position.z=5
 // A photographer's studio for the shine: soft boxes above and at the sides.
 {
  const studio=new THREE.Scene();studio.background=new THREE.Color(.10,.085,.07)
  for(const [x,y,z,w,h,p] of [[0,5,2,6,2.4,9],[-5,1,3,1.4,5,11],[5,.5,2,1,5,7],[0,1,-6,7,3,1]]){
   const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(1,.88,.70).multiplyScalar(p),side:THREE.DoubleSide}))
   m.position.set(x,y,z);m.lookAt(0,0,0);studio.add(m)
  }
  const pmrem=new THREE.PMREMGenerator(renderer);scene.environment=pmrem.fromScene(studio,.015).texture;pmrem.dispose()
 }
 const key=new THREE.DirectionalLight('#ffe9c8',1.9);key.position.set(-2,3,4);scene.add(key)
 const loader=new THREE.TextureLoader()
 const items=await Promise.all(KINDS.map(async(k,i)=>{
  const s=LOOK[k.id],map=s.stone?await loader.loadAsync('home/room/'+s.stone+(small?'-s.webp':'.webp')+'?v=44f4785bfd'):new THREE.CanvasTexture(await ownStone(k.look,small?512:1024))
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.MirroredRepeatWrapping
  map.repeat.setScalar(.42);map.offset.set(.37,.41)
  map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  const face=new THREE.MeshPhysicalMaterial({map,roughness:s.rough,clearcoat:s.coat,clearcoatRoughness:.04,envMapIntensity:.9})
  face.color.setScalar(s.gain)
  const edge=s.body?new THREE.MeshStandardMaterial({color:new THREE.Color(...s.body),roughness:.9}):face
  const mesh=new THREE.Mesh(new THREE.BufferGeometry(),[face,edge]),size=s.first.split('x').map(Number)
  mesh.userData.i=i;scene.add(mesh)
  return {k,mesh,size,l:size[0],w:size[1],shape:'',x:0,y:0,scale:.001,yaw:i?1.6:-1.6,drag:0,phase:i*2.1}
 }))
 // Chrome before 128 measures an enlarged element (zoom) in its own, smaller pixels.
 const ruler=document.createElement('div');ruler.style.cssText='position:absolute;width:10px;zoom:2';document.body.append(ruler)
 const grown=ruler.getBoundingClientRect().width>15;ruler.remove()
 let chosen=-1,open=false,going=false,frame=0,last=0,time=0,W=0,ui=1,H=0,px=0,py=0,mx=0,my=0,grab=null

 // The tile as a slab with softened edges, in metres (portrait: length upright).
 function form(t,k){
  const id=t.l.toFixed(1)+'/'+t.w.toFixed(1)+'/'+k.toFixed(3);if(id===t.shape)return;t.shape=id
  const w=t.w/200,h=t.l/200,r=.006/k,s=new THREE.Shape([[-w,-h],[w,-h],[w,h],[-w,h]].map(p=>new THREE.Vector2(...p)))
  const depth=.035/k
  t.mesh.geometry.dispose()
  t.mesh.geometry=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelOffset:-r,bevelSegments:3}).translate(0,0,-depth/2)
 }
 // Where each tile floats: side by side, or the chosen one beside (phones: above) its sizes.
 function goal(t,i){
  const high=2*5*Math.tan(THREE.MathUtils.degToRad(16)),wide=high*W/H,tall=W<H*.9
  if(chosen<0&&items.length<3){const x=(tall?.235:Math.min(.17,.62/wide*1.0+.03))*wide*(items.length-1);return {x:i?-x:x,y:.03*high,bw:tall?wide*.36:Math.min(wide*.3,1.25),bh:high*(tall?.42:.68)}}
  // Three or four types: in one row, or two by two on tall screens.
  if(chosen<0){
   const cols=tall?2:items.length,row=Math.floor(i/cols),here=Math.min(cols,items.length-row*cols),step=tall?wide*.47:Math.min(wide*.21,1.25)
   return {x:((here-1)/2-i%cols)*step,y:tall?high*(row?-.21:.21):.03*high,bw:step*.76,bh:high*(tall?.25:.6)}
  }
  if(i!==chosen)return {x:(i?-1:1)*wide*.8,y:0,bw:.3,bh:.3,away:true}
  // Phones: centred in the space left above the sizes.
  const free=(side.getBoundingClientRect().top*(grown?1:ui)-box.getBoundingClientRect().top)/H
  return tall?{x:0,y:high*(.5-free/2),bw:wide*.62,bh:high*free*.86}:{x:-wide*.17,y:.01*high,bw:wide*.34,bh:high*.70}
 }
 function draw(dt){
  let busy=!calm
  const ease=(o,k,v,s)=>{o[k]=calm?v:damp(o[k],v,s,dt);if(Math.abs(o[k]-v)<.0005)o[k]=v;else busy=true}
  px=calm?0:damp(px,mx,4,dt);py=calm?0:damp(py,my,4,dt)
  items.forEach((t,i)=>{
   const g=goal(t,i)
   ease(t,'l',t.size[0],7);ease(t,'w',t.size[1],7);ease(t,'x',going?g.x*1.1:g.x,going?1.4:4.5);ease(t,'y',g.y,4.5)
   // Bigger sizes look bigger, but the smallest stays easy to see.
   const k=Math.min(g.bw/(t.w/100),g.bh/(t.l/100))*(.74+.26*Math.min(1,t.l/180))
   ease(t,'scale',g.away?.001:going?k*.72:open?k:.001,going?1.6:5);ease(t,'yaw',0,3);if(!grab)ease(t,'drag',0,3)
   form(t,Math.max(k,.2))
   const m=t.mesh,f=calm?0:1
   m.visible=t.scale>.01
   m.scale.setScalar(t.scale)
   m.position.set(t.x,t.y+f*Math.sin(time*1.1+t.phase)*.035,0)
   m.rotation.set(-.05-py*.12+f*Math.sin(time*.8+t.phase)*.035,(i&&chosen<0?.30:-.30)+px*.22+t.yaw+t.drag+f*Math.sin(time*.6+t.phase)*.09,f*Math.sin(time*.7+t.phase)*.012)
   if(chosen<0){
    const v=new THREE.Vector3(t.x,t.y-g.bh/2-.08,0).project(camera)
    names[i].style.transform='translate(-50%,0) translate('+((v.x+1)/2*W/ui).toFixed(1)+'px,'+((1-v.y)/2*H/ui).toFixed(1)+'px)'
   }
  })
  renderer.render(scene,camera)
  return busy
 }
 function tick(now){
  frame=0;if(!open&&!going||document.hidden)return
  const dt=clamp((now-last)/1000,0,.05);last=now;time+=dt
  // Nothing moves while a section covers the tiles.
  if(open&&document.documentElement.classList.contains('covered')){setTimeout(wake,300);return}
  if(draw(dt))wake()
 }
 function wake(){if(!frame&&(open||going)){if(performance.now()-last>200)last=performance.now();frame=requestAnimationFrame(tick)}}
 function resize(){const w=box.clientWidth,h=box.clientHeight;if(!w||!h||w===W&&h===H)return;W=w;H=h;ui=+getComputedStyle(names[0]).zoom||1;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();wake()}
 function size(s){
  const t=items[chosen];t.size=s
  list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.size===s.join('x'))))
  box.querySelector('.tileNow').innerHTML=text(s)+' <small'+hcLang.text('سم','cm')+'</small>';hcLang.put(box.querySelector('.tileOn'),...on(t.k,s))
  wake()
 }
 function choose(i){
  chosen=i;box.classList.toggle('chosen',i>=0)
  side.inert=i<0;names.forEach(n=>n.inert=i>=0)
  if(i<0)return wake()
  const t=items[i]
  side.querySelectorAll('hc-kinds button').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)))
  list.innerHTML=t.k.sizes.map(s=>'<button type="button" data-size="'+s.join('x')+'">'+text(s)+'</button>').join('')
  size(t.size)
 }
 const hit=new THREE.Raycaster()
 const under=e=>{const r=canvas.getBoundingClientRect();hit.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);return hit.intersectObjects(items.map(t=>t.mesh))[0]?.object.userData.i}
 box.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){mx=e.clientX/innerWidth*2-1;my=1-e.clientY/innerHeight*2;canvas.style.cursor=under(e)>=0?'pointer':''}
  if(grab){const dx=e.clientX-grab.x;grab.moved+=Math.abs(dx);grab.x=e.clientX;const t=items[grab.i];t.drag=clamp(t.drag+dx*.008,-1,1)}
  wake()
 })
 canvas.addEventListener('pointerdown',e=>{const i=under(e);if(e.button||!(i>=0))return;grab={i,x:e.clientX,moved:0};canvas.setPointerCapture(e.pointerId)})
 canvas.addEventListener('pointerup',()=>{if(grab&&grab.moved<8&&chosen<0){choose(grab.i);side.querySelector('hc-kinds button[aria-pressed=true]').focus({preventScroll:true})}})
 canvas.addEventListener('lostpointercapture',()=>{grab=null;wake()})
 box.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.className==='tileClose')onclose()
  else if(b.dataset.kind){choose(+b.dataset.kind);side.querySelector('hc-kinds button[aria-pressed=true]').focus({preventScroll:true})}
  else if(b.dataset.size)size(b.dataset.size.split('x').map(Number))
 })
 document.addEventListener('visibilitychange',wake)
 new ResizeObserver(resize).observe(box)
 // Everything goes to the graphics card now, so the first picture comes at once.
 items.forEach((t,i)=>{form(t,1);t.mesh.position.x=i?-.6:.6;renderer.initTexture(t.mesh.material[0].map)})
 renderer.compile(scene,camera)
 const api={
  box,items,get chosen(){return chosen},get tile(){return chosen<0?null:{type:items[chosen].k.id,size:items[chosen].size.join('x'),code:LOOK[items[chosen].k.id].code}},get open(){return open},
  // again: the tile that was chosen before, with its size (back from the 3D room).
  show(again=-1){
   open=true;going=false;box.inert=false;choose(-1)
   items.forEach((t,i)=>{if(i!==again)t.size=LOOK[t.k.id].first.split('x').map(Number);[t.l,t.w]=t.size;t.scale=.001;t.yaw=i?1.6:-1.6;t.x=t.y=0})
   box.classList.remove('leaving');document.body.append(box);if(again>=0)choose(again);W=0;resize();draw(0);wake()
   box.querySelector(again<0?'.tileName':'hc-kinds button[aria-pressed=true]').focus({preventScroll:true})
  },
  // Escape first goes back to all the tiles.
  back(){if(chosen<0)return false;choose(-1);names[0].focus({preventScroll:true});return true},
  // Leaving is unhurried: the tiles draw back and fade while the showroom comes into focus.
  hide(){if(!open)return;open=false;going=!calm;grab=null;box.inert=true;box.classList.add('leaving');wake();setTimeout(()=>{if(!open){going=false;box.remove()}},calm?0:1300)}
 }
 return api
}
