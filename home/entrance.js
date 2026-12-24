// Home entrance: the showroom panorama as a room you look around in, with the gold crest as a
// real 3D object on the marble wall. Scrolling the page walks the camera from place to place,
// one full turn of the room, and each place opens a section of the site.
// lobby*.webp, crest.json and crest-normal.webp come from home/source/make_assets.py,
// poster*.webp from home/source/make_posters.mjs.
import * as THREE from './../3d/vendor/three/build/three.module.js'

// Room units: the marble wall is 1 away from the viewer. The planes are measured in the photo.
const FLOOR=-0.659,CEILING=0.79,WALL=1,FAR=2.6
const CREST={x:0,y:0.4,width:0.77,depth:0.05,gap:0.022} // same place as CREST in make_assets.py
// The places, in the order of .chapters in layout.js. u, v: position in the photo (0 to 1);
// yaw, pitch: where the camera looks there; step: how far it walks towards it.
const SPOTS=[
 {href:'/product/',name:'Product',note:'المقاسات والخامات',u:.203,v:.52,yaw:1.72,pitch:.04,step:.3},
 {href:'/agency/',name:'Agency',note:'طلب الوكالة',u:.035,v:.53,yaw:2.92,pitch:-.02,step:.45},
 {href:'/3d',name:'3D',note:'الصالة ثلاثية الأبعاد',u:.868,v:.6,yaw:3.85,pitch:.02,step:.3},
 {href:'/360-Export',name:'VR 360°',note:'جرّب البلاط داخل الغرف',u:.5,v:.655,yaw:2*Math.PI,pitch:0,step:0}
]
const direction=(u,v)=>{
 const yaw=(u-.5)*2*Math.PI,lat=(.5-v)*Math.PI
 return new THREE.Vector3(Math.sin(yaw)*Math.cos(lat),Math.sin(lat),-Math.cos(yaw)*Math.cos(lat))
}
// Where a line of sight meets the room.
function hitRoom(d){
 let t=FAR
 if(d.z<0)t=Math.min(t,WALL/-d.z)
 if(d.y<0)t=Math.min(t,FLOOR/d.y)
 if(d.y>0)t=Math.min(t,CEILING/d.y)
 return d.clone().multiplyScalar(t)
}
const clamp=THREE.MathUtils.clamp,damp=THREE.MathUtils.damp

export default async function entrance(hero){
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 const small=matchMedia('(max-width:780px),(pointer:coarse)').matches
 const canvas=document.createElement('canvas')
 canvas.tabIndex=0
 canvas.setAttribute('role','img')
 canvas.setAttribute('aria-label','Haider Kozer showroom entrance. Scroll to walk through it; drag or use the left and right arrow keys to look around.')
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,small?1.5:2))
 renderer.toneMapping=THREE.ACESFilmicToneMapping
 renderer.toneMappingExposure=1
 const load=url=>new THREE.TextureLoader().loadAsync(url)
 let photo,relief,outline
 try{
  [photo,relief,outline]=await Promise.all([
   load(small||renderer.capabilities.maxTextureSize<4096?'home/lobby-2k.webp':'home/lobby.webp'),
   load('home/crest-normal.webp'),
   fetch('home/crest.json').then(r=>{if(!r.ok)throw new Error('crest.json '+r.status);return r.json()})
  ])
 }catch(err){renderer.dispose();throw err}

 const scene=new THREE.Scene()
 const camera=new THREE.PerspectiveCamera(70,1,0.05,10)
 camera.rotation.order='YXZ'

 // ---- The room: a sphere pushed out onto the wall, floor and ceiling planes, so it has real
 // depth when the viewpoint shifts. The photo is looked up by direction for every pixel.
 // The photo is already a finished picture: its colours go to the screen unchanged.
 photo.generateMipmaps=false
 photo.minFilter=THREE.LinearFilter
 photo.wrapS=THREE.RepeatWrapping
 const roomShape=new THREE.SphereGeometry(1,192,96),at=roomShape.attributes.position,p=new THREE.Vector3()
 for(let i=0;i<at.count;i++){p.fromBufferAttribute(at,i).normalize();p.copy(hitRoom(p));at.setXYZ(i,p.x,p.y,p.z)}
 scene.add(new THREE.Mesh(roomShape,new THREE.ShaderMaterial({
  side:THREE.BackSide,uniforms:{photo:{value:photo}},
  vertexShader:'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform sampler2D photo;varying vec3 vDir;void main(){vec3 d=normalize(vDir);gl_FragColor=vec4(texture2D(photo,vec2(atan(d.x,-d.z)/6.2831853+0.5,asin(clamp(d.y,-1.0,1.0))/3.14159265+0.5)).rgb,1.0);}'
 })))

 // ---- The gold crest reflects the showroom itself. The photo clips its lamps at white, so the
 // brightest parts are made brighter again before it is used as light.
 function lightFromPhoto(){
  const w=256,h=128,c=document.createElement('canvas');c.width=w;c.height=h
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(photo.image,0,0,w,h)
  const px=ctx.getImageData(0,0,w,h).data,out=new Float32Array(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4,o=((h-1-y)*w+x)*4,rgb=[0,1,2].map(k=>Math.pow(px[i+k]/255,2.2))
   const boost=1+7*Math.pow(Math.max(...rgb),4)
   for(let k=0;k<3;k++)out[o+k]=rgb[k]*boost
   out[o+3]=1
  }
  const t=new THREE.DataTexture(out,w,h,THREE.RGBAFormat,THREE.FloatType)
  t.mapping=THREE.EquirectangularReflectionMapping;t.needsUpdate=true
  t.magFilter=t.minFilter=THREE.LinearFilter
  const pmrem=new THREE.PMREMGenerator(renderer),env=pmrem.fromEquirectangular(t).texture
  t.dispose();pmrem.dispose()
  return env
 }
 scene.environment=lightFromPhoto()
 canvas.addEventListener('webglcontextrestored',()=>{scene.environment=lightFromPhoto();wake()})

 const [x0,y0,x1,y1]=outline.box,unit=CREST.width/(x1-x0),cx=(x0+x1)/2,cy=(y0+y1)/2
 const path=(pts,P)=>new P(pts.map(([x,y])=>new THREE.Vector2(x-cx,cy-y)))
 const shapes=outline.shapes.map(s=>{const shape=path(s.outline,THREE.Shape);shape.holes=s.holes.map(h=>path(h,THREE.Path));return shape})
 const depth=CREST.depth/unit,bevel=2.2
 // The relief picture has a 6 px margin around the outline's box (make_assets.py).
 const rx=Math.floor(x0)-6,ry=Math.floor(y0)-6,rw=Math.ceil(x1)+6-rx,rh=Math.ceil(y1)+6-ry
 const crestShape=new THREE.ExtrudeGeometry(shapes,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:2,curveSegments:1})
 const pos=crestShape.attributes.position,uv=crestShape.attributes.uv
 for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+cx-rx)/rw,1-(cy-pos.getY(i)-ry)/rh)
 crestShape.translate(0,0,-depth/2)
 const gold={color:'#d9a441',metalness:1,envMapIntensity:1.15}
 const crest=new THREE.Mesh(crestShape,[
  new THREE.MeshStandardMaterial({...gold,roughness:.24,normalMap:relief}),
  new THREE.MeshStandardMaterial({...gold,color:'#a87429',roughness:.34})
 ])
 crest.scale.setScalar(unit)
 crest.position.set(CREST.x,CREST.y,-WALL+CREST.gap+CREST.depth/2)
 scene.add(crest)
 // A lamp that passes over the gold now and then.
 const glint=new THREE.PointLight('#fff1d0',0,3,2)
 scene.add(glint)

 // ---- Points in the room. The same links are in .chapters for keyboards and screen readers.
 const layer=document.createElement('nav')
 layer.className='spots'
 layer.setAttribute('aria-hidden','true')
 const spots=SPOTS.map(s=>{
  const a=document.createElement('a')
  a.href=s.href
  a.tabIndex=-1
  a.innerHTML='<i></i><span><b>'+s.name+'</b><small lang="ar" dir="rtl">'+s.note+'</small></span>'
  layer.append(a)
  return {a,point:hitRoom(direction(s.u,s.v))}
 })
 const chapters=[...hero.querySelectorAll('.chapters hc-place')]
 const tools=document.createElement('div')
 tools.className='look'
 tools.innerHTML='<button type="button" data-go="-1" aria-label="Previous place">‹</button><button type="button" data-zoom="-1" aria-label="Zoom out">−</button><button type="button" data-zoom="1" aria-label="Zoom in">+</button><button type="button" data-go="1" aria-label="Next place">›</button>'
 const hint=document.createElement('p')
 hint.className='dragHint';hint.lang='ar';hint.dir='rtl'
 hint.textContent='انزل للتنقّل، واسحب للتجوّل'

 // ---- The camera. Its place comes from the scroll position (0 = the crest, 1 = Product, ...);
 // dragging looks away from there until the next scroll. The view eases towards its target and
 // nothing is drawn while it rests.
 const journey=hero.parentElement,stops=[{yaw:0,pitch:.1,step:0},...SPOTS.map(s=>({...s}))],end=stops.length-1
 const now={yaw:0,pitch:.1,step:0,zoom:1,px:0,py:0},to={...now},look={yaw:0,pitch:0},limit=.75
 let baseFov=78,width=0,height=0,frame=0,last=0,visible=true,shine=-1,spin=0,dragging=null,moved=0,place=0
 function wake(){if(!frame&&visible){last=performance.now();frame=requestAnimationFrame(tick)}}
 function aim(){
  // Rests at each place, then moves smoothly to the next; with reduced motion it cuts.
  const i=Math.min(Math.floor(place),end-1),f=calm?Math.round(place-i):THREE.MathUtils.smootherstep(place-i,.12,.88)
  const mix=k=>stops[i][k]+(stops[i+1][k]-stops[i][k])*f
  to.yaw=mix('yaw')+look.yaw
  to.pitch=clamp(mix('pitch')+look.pitch,-limit,limit)
  to.step=mix('step')
  const at=Math.round(place),there=Math.abs(place-at)<.3
  chapters.forEach((c,n)=>c.classList.toggle('on',there&&n===at-1))
  spots.forEach((s,n)=>s.a.classList.toggle('here',n===at-1))
  wake()
 }
 const span=()=>(journey.offsetHeight-hero.offsetHeight)/end
 function walk(){
  const before=place
  place=clamp((hero.getBoundingClientRect().top-journey.getBoundingClientRect().top)/span(),0,end)
  if(place===before)return
  if(Math.abs(place-before)*span()>2){look.yaw=look.pitch=0;to.zoom=1}
  if(place>.15)hint.classList.add('done')
  aim()
 }
 function goTo(n){scrollTo({top:scrollY+journey.getBoundingClientRect().top-(parseFloat(getComputedStyle(hero).top)||0)+clamp(n,0,end)*span(),behavior:calm?'auto':'smooth'})}
 function home(){look.yaw=look.pitch=0;to.zoom=1;aim()}
 function resize(){
  const w=hero.clientWidth,h=hero.clientHeight
  if(!w||!h||w===width&&h===height)return
  width=w;height=h
  renderer.setSize(w,h,false)
  camera.aspect=w/h
  // Tall screens see higher and lower, and stand further back from the crest so that the name
  // under it still fits across.
  baseFov=w<h?92:78
  stops[0].step=Math.min(0,1-.84/(Math.tan(THREE.MathUtils.degToRad(baseFov/2))*w/h))
  stops[end].step=stops[0].step+SPOTS[end-1].step
  // Wide screens have the card on the right: look a little that way, so the name stays clear of it.
  stops[end].yaw=SPOTS[end-1].yaw-(w>780?.2:0)
  aim();now.step=to.step
  draw();wake()
 }
 const v=new THREE.Vector3(),view=new THREE.Vector3()
 function draw(){
  camera.fov=2*THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(baseFov/2))/now.zoom))
  camera.rotation.set(now.pitch,now.yaw,0)
  // Forward along the floor, plus a small shift to the side with the mouse.
  camera.position.set(-Math.sin(now.yaw)*now.step+Math.cos(now.yaw)*now.px*.07,now.py*.035,-Math.cos(now.yaw)*now.step-Math.sin(now.yaw)*now.px*.07)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  crest.rotation.set(-now.py*.1,now.px*.22+spin,0)
  camera.getWorldDirection(view)
  for(const s of spots){
   v.copy(s.point).sub(camera.position)
   const ahead=v.dot(view)>0
   v.copy(s.point).project(camera)
   const shown=ahead&&Math.abs(v.x)<.97&&Math.abs(v.y)<.95
   s.a.classList.toggle('off',!shown)
   if(shown)s.a.style.transform='translate('+((v.x+1)/2*width).toFixed(1)+'px,'+((1-v.y)/2*height).toFixed(1)+'px)'
  }
  renderer.render(scene,camera)
 }
 function tick(time){
  frame=0
  const dt=clamp((time-last)/1000,0,.1);last=time
  let busy=false
  for(const [k,speed] of [['yaw',7],['pitch',7],['step',7],['zoom',7],['px',3.5],['py',3.5]]){
   now[k]=calm?to[k]:damp(now[k],to[k],speed,dt)
   if(Math.abs(now[k]-to[k])<.0004)now[k]=to[k];else busy=true
  }
  if(spin){spin=damp(spin,0,2.2,dt);if(Math.abs(spin)<.002)spin=0;busy=true}
  if(shine>=0){
   shine+=dt/2.4
   const t=Math.min(shine,1)
   glint.position.set(-.75+1.5*t,CREST.y+.25-.2*t,-.62)
   glint.intensity=1.6*Math.sin(Math.PI*t)
   if(shine>=1)shine=-1
   busy=true
  }
  draw()
  if(busy)wake()
 }

 const crestHit=new THREE.Raycaster(),ndc=new THREE.Vector2()
 const onCrest=e=>{
  const r=canvas.getBoundingClientRect()
  ndc.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
  crestHit.setFromCamera(ndc,camera)
  const q=crestHit.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),-crest.position.z),v)
  return !!q&&Math.abs(q.x-CREST.x)<CREST.width/2&&Math.abs(q.y-CREST.y)<CREST.width/2
 }
 canvas.addEventListener('pointerdown',e=>{
  if(e.button)return
  dragging={x:e.clientX,y:e.clientY};moved=0
  canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
  if(!dragging)return
  const k=THREE.MathUtils.degToRad(camera.fov)/height,dx=e.clientX-dragging.x,dy=e.clientY-dragging.y
  moved+=Math.abs(dx)+Math.abs(dy)
  look.yaw+=dx*k*1.2
  // On touch, up and down scrolls the page.
  if(e.pointerType==='mouse')look.pitch=clamp(look.pitch+dy*k*1.2,-limit,limit)
  dragging={x:e.clientX,y:e.clientY}
  if(moved>12)hint.classList.add('done')
  aim()
 })
 canvas.addEventListener('pointerup',e=>{
  if(dragging&&moved<6&&!calm&&!spin&&onCrest(e)){spin=-2*Math.PI;shine=0;wake()}
 })
 canvas.addEventListener('lostpointercapture',()=>dragging=null)
 canvas.addEventListener('dblclick',e=>{if(!onCrest(e))home()})
 canvas.addEventListener('keydown',e=>{
  // Up and down keep scrolling the page, which is the walk.
  const turn={ArrowLeft:.3,ArrowRight:-.3}[e.key]
  if(!turn)return
  look.yaw+=turn
  e.preventDefault();hint.classList.add('done');aim()
 })
 if(!calm)hero.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse')return
  const r=hero.getBoundingClientRect()
  to.px=(e.clientX-r.left)/r.width*2-1
  to.py=1-(e.clientY-r.top)/r.height*2
  wake()
 })
 if(!calm)hero.addEventListener('pointerleave',()=>{to.px=to.py=0;wake()})
 tools.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  hint.classList.add('done')
  if(b.dataset.zoom)to.zoom=clamp(to.zoom*(b.dataset.zoom>0?1.25:.8),.8,2)
  else goTo((b.dataset.go>0?Math.floor(place+.05):Math.ceil(place-.05))+ +b.dataset.go)
  wake()
 })
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)wake()}).observe(hero)

 addEventListener('scroll',walk,{passive:true})

 hero.append(canvas,layer,tools,hint)
 resize();walk();aim();Object.assign(now,to);draw()
 new ResizeObserver(resize).observe(hero)
 await new Promise(requestAnimationFrame)
 hero.classList.add('live')
 if(!calm){
  shine=0;wake()
  setInterval(()=>{if(visible&&!document.hidden&&shine<0){shine=0;wake()}},9000)
 }
 window.__hcEntrance={now,to,look,goTo,get place(){return place},spots,renderer,draw,home}
}
