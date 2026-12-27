// Home entrance: a walk through the Haider Kozer showroom, a real 3D room built in Blender
// (home/source/build_showroom.py, loaded by showroom.js), with the gold crest on its marble wall.
// Scrolling the page walks the camera from place to place, from the crest round to the stairs, and each
// place opens a section of the site. crest.json and crest-normal.webp come from
// home/source/make_assets.py, poster*.webp from home/source/make_posters.mjs.
import * as THREE from './../3d/vendor/three/build/three.module.js'
import {quality,light,ratio} from './../quality.js?v=b572e8c8b1'
import {loadShowroom,picture,picturesOf,again} from './showroom.js?v=b572e8c8b1'
import plaque from './plaque.js?v=b572e8c8b1'

// Metres; x right, y up, the logo wall is at z = -5.5.
// The places, in the order of .chapters in index.html. from: where the camera stands; to: what it
// looks at; turn: full turns added so that the walk keeps going the same way round.
const START={from:[0,1.65,1.6],to:[0,2.12,-5.5],turn:0}
const NAMEWALL=[[-4.5,.1],[4.5,.1],[4.5,1.2],[-4.5,1.2],[-2,3.6],[2,3.6],[0,2]].map(([x,y])=>new THREE.Vector3(x,y,-5.4))
const SPOTS=[
 {href:'/product/',name:['المنتجات','Product'],note:['المقاسات والخامات','Sizes and materials'],point:[-5.35,1.72,-2.15],from:[-2.0,1.65,-1.2],to:[-6.2,1.85,-2.35],turn:0},
 {href:'/3d',name:['3D','3D'],note:['الصالة ثلاثية الأبعاد','The living room in 3D'],point:[6.6,1.05,3.1],from:[2.6,1.65,-1.6],to:[6.5,1.62,4.2],turn:1},
 {href:'/about/',name:['من نحن','About us'],note:['منذ 2008','Since 2008'],point:[8.36,2.2,2.45],from:[4.25,1.65,1.55],to:[8.5,2.42,3.35],turn:1},
 // The sofa under the gallery. Its mark shows only from the place before it: elsewhere the stairs hide it.
 {href:'/contact/',name:['تواصل معنا','Contact'],note:['الهاتف والحسابات','Phone and accounts'],point:[6.97,1.15,8.85],from:[4.45,1.5,6.2],to:[5.8,1.0,9.3],turn:1,late:true}
]
// The place in front of the stairs: the flight into the 3D room starts there.
const ROOM=SPOTS.findIndex(s=>s.href==='/3d')+1
const clamp=THREE.MathUtils.clamp,damp=THREE.MathUtils.damp

export default async function entrance(hero,canvas,context){
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 const small=light
 canvas.tabIndex=0
 canvas.setAttribute('role','img')
 hcLang.name(canvas,'مدخل معرض Haider Kozer. انزل بالصفحة للتنقّل، واسحب أو استخدم السهمين للنظر حولك.','Haider Kozer showroom entrance. Scroll to walk through it; drag or use the left and right arrow keys to look around.')
 // The graphics card wakes up in its own time: the first question to it would hold the page until it has. A fence tells
 // when it is there; the files are on their way meanwhile.
 let renderer
 const card=(async()=>{
  const fence=context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE,0),until=performance.now()+4000;context.flush()
  while(fence&&context.getSyncParameter(fence,context.SYNC_STATUS)!==context.SIGNALED&&performance.now()<until)await new Promise(go=>setTimeout(go,16))
  context.deleteSync(fence)
  renderer=new THREE.WebGLRenderer({canvas,context,antialias:true})
  renderer.setPixelRatio(ratio(small?1.5:2))
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.15
  return renderer
 })()
 let hall,relief,nameRelief,outline
 try{
  [hall,relief,nameRelief,outline]=await Promise.all([
   loadShowroom(card,small),
   picture('home/crest-normal.webp?v=a5430dee71'),
   picture('home/room/name-normal.webp?v=44f4785bfd'),
   fetch('home/crest.json?v=79188a4bfb').then(r=>{if(!r.ok)throw new Error('crest.json '+r.status);return r.json()})
  ])
 }catch(err){renderer?.dispose();throw err}

 const scene=new THREE.Scene()
 scene.background=new THREE.Color('#0b0806')
 scene.add(hall.room)
 const camera=new THREE.PerspectiveCamera(62,1,0.08,40)
 camera.rotation.order='YXZ'

 // ---- Gold and crystal reflect the showroom itself, taken once from the middle of it.
 // rest(): lets the page breathe between the steps.
 async function takeReflections(rest=()=>{}){
  const pmrem=new THREE.PMREMGenerator(renderer)
  scene.environment=pmrem.fromScene(scene,0,.1,40,{size:256,position:new THREE.Vector3(0,2,-.5)}).texture
  await rest()
  // The ribbons are close to the floor and the light lines: they get their own, from right before them.
  const bars=hall.room.getObjectByName('Ribbons');bars.visible=false
  bars.material.envMap=pmrem.fromScene(scene,0,.1,40,{size:small?256:512,position:new THREE.Vector3(.6,.95,-3.7)}).texture
  bars.visible=true
  pmrem.dispose()
 }

 const [x0,y0,x1,y1]=outline.box,CREST=hall.crest,unit=CREST.width/(x1-x0),cx=(x0+x1)/2,cy=(y0+y1)/2
 const path=(pts,P)=>new P(pts.map(([x,y])=>new THREE.Vector2(x-cx,cy-y)))
 const shapes=outline.shapes.map(s=>{const shape=path(s.outline,THREE.Shape);shape.holes=s.holes.map(h=>path(h,THREE.Path));return shape})
 const depth=CREST.depth/unit,bevel=2.2
 // The relief picture has a 6 px margin around the outline's box (make_assets.py).
 const rx=Math.floor(x0)-6,ry=Math.floor(y0)-6,rw=Math.ceil(x1)+6-rx,rh=Math.ceil(y1)+6-ry
 const crestShape=new THREE.ExtrudeGeometry(shapes,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:2,curveSegments:1})
 const pos=crestShape.attributes.position,uv=crestShape.attributes.uv
 for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+cx-rx)/rw,1-(cy-pos.getY(i)-ry)/rh)
 crestShape.translate(0,0,-depth/2)
 // The sides follow curves cut into short straight pieces: they shine as one round surface, and only
 // real edges (more than 37 degrees) stay edges.
 {
  const n=crestShape.attributes.normal,sides=crestShape.groups.filter(g=>g.materialIndex===1),near=new Map(),from=n.array.slice()
  const key=i=>Math.round(pos.getX(i)*20)+','+Math.round(pos.getY(i)*20)+','+Math.round(pos.getZ(i)*20)
  for(const {start,count} of sides)for(let i=start;i<start+count;i++){const k=key(i),l=near.get(k);if(l)l.push(i);else near.set(k,[i])}
  for(const l of near.values())for(const i of l){
   const x=from[i*3],y=from[i*3+1],z=from[i*3+2];let a=0,b=0,c=0
   for(const j of l){const u=from[j*3],v=from[j*3+1],w=from[j*3+2];if(x*u+y*v+z*w>.8){a+=u;b+=v;c+=w}}
   const r=Math.hypot(a,b,c)||1;n.setXYZ(i,a/r,b/r,c/r)
  }
 }
 const crest=new THREE.Mesh(crestShape,[
  hall.gold({normalMap:relief,envMapIntensity:1.7}),
  hall.gold({roughness:.34})
 ])
 crest.scale.setScalar(unit)
 crest.position.set(CREST.x,CREST.z,-CREST.y+.06+CREST.depth/2)
 scene.add(crest)
 // The name in the same gold with the same rounded relief (make_name.py; 2 cm margin).
 {
  const letters=hall.room.getObjectByName('Name'),g=letters.geometry,p=g.attributes.position,m=.02
  g.computeBoundingBox()
  const {min,max}=g.boundingBox,uv=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i++){uv[i*2]=(p.getX(i)-min.x+m)/(max.x-min.x+2*m);uv[i*2+1]=(p.getY(i)-min.y+m)/(max.y-min.y+2*m)}
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2))
  nameRelief.anisotropy=relief.anisotropy=8
  letters.material=hall.gold({normalMap:nameRelief,envMapIntensity:1.7})
 }
 // Now and then a soft gleam passes over the gold, and only over the gold: it comes from outside the
 // letters and leaves them, so nothing lights up or goes out on the wall.
 const gleam={value:-9}
 for(const m of [...crest.material,hall.room.getObjectByName('Name').material])m.onBeforeCompile=sh=>{
  sh.uniforms.gleam=gleam
  sh.vertexShader='varying float vGleam;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n\tvec3 gp=(modelMatrix*vec4(transformed,1.0)).xyz;vGleam=gp.x+0.35*gp.y;')
  sh.fragmentShader='uniform float gleam;varying float vGleam;\n'+sh.fragmentShader.replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>\n\tfloat pass=(vGleam-gleam)/0.42;radiance*=1.0+1.1*exp(-pass*pass);')
 }
 // The crest's shadow on the marble: its shape thrown on the wall by the lamps above and in front of
 // it, softer, wider and lighter the further it stands from the wall. Drawn again when it moves.
 const cast=(()=>{
  const W=4.4,box=hall.shadow.box.value.set(CREST.x-W/2,CREST.z-W/2-.35,W,W),size=small?256:512
  const target=(n,mip)=>new THREE.WebGLRenderTarget(n,n,{depthBuffer:false,generateMipmaps:mip,minFilter:mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter})
  const shape=target(size,true),half=target(size/2,true),soft=target(size,false),flat=new THREE.Scene(),blur=new THREE.Scene(),eye=new THREE.Camera()
  const copy=new THREE.Mesh(crestShape,new THREE.ShaderMaterial({uniforms:{box:{value:box},wall:{value:-CREST.y},axis:{value:new THREE.Vector2(CREST.x,CREST.z)}},side:THREE.DoubleSide,depthTest:false,depthWrite:false,
   vertexShader:'uniform vec4 box;uniform float wall;uniform vec2 axis;void main(){vec3 p=(modelMatrix*vec4(position,1.0)).xyz;float gap=p.z-wall;vec2 q=axis+(p.xy-axis)*(1.0+0.10*gap);q.y-=0.40*gap;gl_Position=vec4((q-box.xy)/box.zw*2.0-1.0,0.0,1.0);}',
   fragmentShader:'void main(){gl_FragColor=vec4(1.0);}'}))
  copy.matrixAutoUpdate=false;copy.frustumCulled=false;flat.add(copy)
  const pass=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{map:{value:null},step:{value:new THREE.Vector2()},level:{value:0}},depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
   fragmentShader:'uniform sampler2D map;uniform vec2 step;uniform float level;varying vec2 at;void main(){float sum=0.0,all=0.0;for(int i=-4;i<=4;i++){float x=float(i)*0.62,w=exp(-0.5*x*x);sum+=w*textureLod(map,at+step*x,level).r;all+=w;}gl_FragColor=vec4(vec3(sum/all),1.0);}'}))
  pass.frustumCulled=false;blur.add(pass);hall.shadow.map.value=soft.texture
  let last=''
  const run=(from,to,x,y,level)=>{const u=pass.material.uniforms;u.map.value=from.texture;u.step.value.set(x,y);u.level.value=level;renderer.setRenderTarget(to);renderer.render(blur,eye)}
  return force=>{
   const key=[crest.rotation.x,crest.rotation.y,crest.position.z].map(n=>n.toFixed(4)).join()
   if(key===last&&!force)return
   last=key;crest.updateMatrixWorld();copy.matrix.copy(crest.matrixWorld);copy.matrixWorld.copy(crest.matrixWorld)
   const gap=crest.position.z+CREST.y,wide=(.012+.055*gap)/W
   hall.shadow.depth.value=.76/(1+.45*gap)
   renderer.setRenderTarget(shape);renderer.clear();renderer.render(flat,eye)
   const level=n=>Math.max(0,Math.log2(wide*.62*n))
   run(shape,half,wide,0,level(size));run(half,soft,0,wide,level(size/2));renderer.setRenderTarget(null)
  }
 })()
 // ---- Everything the graphics card needs, in small steps, so that the page never stands still while the showroom
 // opens over its still picture: the pictures one by one, then the shaders, built side by side outside the script.
 let ready=false,since=performance.now()
 const nextFrame=()=>new Promise(go=>{const late=setTimeout(go,60);requestAnimationFrame(()=>{clearTimeout(late);setTimeout(go)})})
 const breathe=async()=>{if(performance.now()-since>10){await nextFrame();since=performance.now()}}
 plaque(hall.room,hall.gold,small,Math.min(16,renderer.capabilities.getMaxAnisotropy()),()=>{if(ready){resting=true;wake()}})
 await breathe()
 for(const t of picturesOf(scene)){renderer.initTexture(t);await breathe()}
 {
  // A dark reflection stands in until the real one is taken: a shader is made for a reflection of that size, so the same serve on.
  const bars=hall.room.getObjectByName('Ribbons'),pmrem=new THREE.PMREMGenerator(renderer),night=new THREE.Scene(),dark=size=>pmrem.fromScene(night,0,.1,40,{size})
  const all=dark(256),own=dark(small?256:512);scene.environment=all.texture;bars.material.envMap=own.texture;pmrem.dispose();await breathe()
  const build=()=>renderer.extensions.has('KHR_parallel_shader_compile')?renderer.compileAsync(scene,camera):Promise.resolve(renderer.compile(scene,camera))
  // Once for the mirror and the reflections (they are drawn into a picture), once for the screen.
  const probe=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType}),inside=()=>{renderer.setRenderTarget(probe);const done=build();renderer.setRenderTarget(null);return done}
  inside();await breathe();await build();await inside();probe.dispose()
  crest.visible=false;await takeReflections(breathe);crest.visible=true;all.dispose();own.dispose();await breathe()
 }
 // The card lost everything (a tablet coming back from another app): nothing is drawn until the pictures are there again.
 canvas.addEventListener('webglcontextlost',()=>{ready=false})
 canvas.addEventListener('webglcontextrestored',async()=>{await again();ready=true;await takeReflections();cast(true);resting=true;wake()})

 // ---- Points in the room. The same links are in .chapters for keyboards and screen readers.
 const layer=document.createElement('nav')
 layer.className='spots'
 layer.setAttribute('aria-hidden','true')
 const spots=SPOTS.map(s=>{
  const a=document.createElement('a')
  a.href=s.href
  a.tabIndex=-1
  a.innerHTML='<i></i><span><b'+hcLang.text(...s.name)+'</b><small'+hcLang.text(...s.note)+'</small></span>'
  layer.append(a)
  return {a,point:new THREE.Vector3(...s.point),late:s.late}
 })
 const chapters=[...hero.querySelectorAll('.chapters hc-place')]
 const tools=document.createElement('div')
 tools.className='look'
 tools.innerHTML='<button type="button" data-go="-1" '+hcLang.label('المكان السابق','Previous place')+'>‹</button><button type="button" data-zoom="-1" '+hcLang.label('تصغير','Zoom out')+'>−</button><button type="button" data-zoom="1" '+hcLang.label('تكبير','Zoom in')+'>+</button><button type="button" data-go="1" '+hcLang.label('المكان التالي','Next place')+'>›</button>'
 const hint=document.createElement('p')
 hint.className='dragHint'
 hcLang.put(hint,'انزل للتنقّل، واسحب للتجوّل','Scroll to walk, drag to look')

 // ---- The camera. Its place comes from the scroll position (0 = the crest, 1 = Product, ...);
 // dragging looks away from there until the next scroll. The view eases towards its target and
 // nothing is drawn while it rests.
 const journey=hero.parentElement,end=SPOTS.length
 // Every place as camera position and direction.
 const stand=({from,to,turn})=>{
  const [x,y,z]=from,dx=to[0]-x,dy=to[1]-y,dz=to[2]-z
  return {x,y,z,yaw:Math.atan2(-dx,-dz)+turn*2*Math.PI,pitch:Math.atan2(dy,Math.hypot(dx,dz))}
 }
 const stops=[START,...SPOTS].map(stand),ABOUT=SPOTS.findIndex(s=>s.href==='/about/'),SEAT=SPOTS.findIndex(s=>s.href==='/contact/'),moves=['x','y','z','yaw','pitch']
 const now={...stops[0],zoom:1,px:0,py:0,dive:0},to={...now},look={yaw:0,pitch:0},limit=.75,TURN=4
 let baseFov=62,width=0,height=0,frame=0,last=0,visible=true,shine=-1,spin=0,turning=-1,dragging=null,moved=0,place=0,told=-1
 // goal: where the scroll asks to be (place follows it, no faster than PACE places a second); hand: when a finger, a wheel
 // or a key last scrolled; glide: a walk straight to a place that was pressed.
 let goal=0,hand=0,touching=false,glide=null
 const PACE=.42,wound=a=>2*Math.PI*Math.round(a/(2*Math.PI))
 let resting=false,mark=0,before=0
 const sharp=quality(renderer,()=>hall.resize(width*renderer.getPixelRatio(),height*renderer.getPixelRatio()),()=>{resting=true;wake()})
 function wake(){if(!frame&&visible){last=performance.now();frame=requestAnimationFrame(tick)}}
 function aim(){
  // Rests at each place, then moves smoothly to the next; with reduced motion it cuts.
  const i=Math.min(Math.floor(place),end-1),f=calm?Math.round(place-i):THREE.MathUtils.smootherstep(place-i,REST,1-REST)
  const mix=k=>stops[i][k]+(stops[i+1][k]-stops[i][k])*f
  for(const k of moves)to[k]=glide?glide.from[k]+(glide.to[k]-glide.from[k])*glide.at:mix(k)
  if(glide)to.zoom=glide.from.zoom+(1-glide.from.zoom)*glide.at
  to.yaw+=look.yaw
  to.pitch=clamp(to.pitch+look.pitch,-limit,limit)
  const at=Math.round(place),there=Math.abs(place-at)<.3&&!(glide&&glide.at<.8)&&!(back?.path&&at!==back.n)      // straight from the room: no card on the way
  if(at!==told){told=at;hero.dispatchEvent(new CustomEvent('hc:place',{detail:at}))}
  chapters.forEach((c,n)=>c.classList.toggle('on',there&&n===at-1))
  spots.forEach((s,n)=>s.a.classList.toggle('here',n===at-1))
  wake()
 }
 const span=()=>(journey.offsetHeight-hero.offsetHeight)/end
 // Straight ahead again, by the short way round: whole turns that were looked around are not unwound.
 function ahead(){now.yaw-=wound(look.yaw);look.yaw=look.pitch=0;to.zoom=1}
 function walk(){
  if(glide)return
  const asked=clamp((hero.getBoundingClientRect().top-journey.getBoundingClientRect().top)/span(),0,end),time=performance.now()
  if(!calm&&!trip&&hand&&time-hand<400){
   // Scrolled by hand, however fast: never past the next place before the camera is there (the owner's wish: it
   // passes them all), so one quick swipe is one place.
   goal=clamp(asked,Math.ceil(place-.06)-1,Math.floor(place+.06)+1);hand=time
   if(!touching&&Math.abs(asked-goal)*span()>1)scrollFrom(goal)
   if(Math.abs(goal-place)*span()>2)ahead()
   wake();return
  }
  const before=place
  place=goal=asked
  if(place===before)return
  if(Math.abs(place-before)*span()>2)ahead()
  if(place>.15)hint.classList.add('done')
  aim()
 }
 // Every movement that answers a click: under way at once, even in the middle, a long soft arrival.
 const stride=t=>{const p=.07,q=.5,v=1/(1-p/2-q/2);return t<p?v*t*t/(2*p):t<1-q?v*(t-p/2):1-v*(1-t)*(1-t)/(2*q)}
 // Where the camera stands between the places (aim), and the scroll position that puts it there.
 const REST=.12,rise=u=>THREE.MathUtils.smootherstep(u,0,1)
 const along=n=>{const i=Math.min(Math.floor(n),end-1);return i+THREE.MathUtils.smootherstep(n-i,REST,1-REST)}
 const scrollFor=c=>{
  const i=Math.min(Math.floor(c),end-1),f=c-i
  if(f<=0||f>=1)return c
  let lo=0,hi=1
  for(let k=0;k<24;k++){const m=(lo+hi)/2;if(rise(m)<f)lo=m;else hi=m}
  return i+REST+(1-2*REST)*lo
 }
 // Menu, marks and arrows walk at the showroom's own calm pace (the browser's smooth scroll is too
 // quick): three and a half seconds to the next place. The walk moves the camera itself, so the rest that
 // scrolling has at each place adds no wait. Any touch, wheel or key hands over to the visitor.
 let trip=null
 const scrollFrom=n=>scrollTo({top:scrollY+journey.getBoundingClientRect().top-(parseFloat(getComputedStyle(hero).top)||0)+n*span(),behavior:'instant'}),jump=n=>{hand=0;scrollFrom(n)}
 function goTo(n){
  n=clamp(n,0,end)
  if((glide||trip)?.n===n)return
  if(calm||!glide&&Math.abs(n-place)<.02&&!leaving){trip=null;jump(n);walk();if(!calm){ahead();aim()}return}
  if(!leaving&&!back&&!way&&Number.isInteger(n)){straightTo(n);return}
  glide=null
  const straight=descend(n)
  // Unseen behind the room: from the place next to it, so the walk of the page is as short as the flight.
  if(straight&&Math.abs(n-place)>1.01){jump(n-Math.sign(n-place));walk()}
  const mine=trip={n},a=along(place),long=straight&&n>1?straight:1.9+1.6*Math.abs(n-a)
  // Counted frame by frame, so a slow moment lengthens the walk instead of making it jump.
  let t=0,before=performance.now()
  const step=()=>{
   if(trip!==mine)return
   const at=performance.now();t=Math.min(1,t+Math.min(.25,(at-before)/1000)/long);before=at
   const c=a+(n-a)*stride(t)
   jump(t<1?scrollFor(c):n);walk()      // at once: whoever waits for the arrival reads the place
   if(t<1)requestAnimationFrame(step);else trip=null
  }
  step()
 }
 // From where the camera stands and looks, straight to the place: the ways between them are free. The page is put there at
 // once (nothing of it shows), the cards and the menu follow half way. Dragging still looks around on the way.
 function straightTo(n){
  trip=null;hint.classList.add('done')
  const end=stops[n];now.yaw+=wound(end.yaw-now.yaw);look.yaw=look.pitch=0
  const from={...now},mine=glide={n,from,to:end,at:0},old=place
  const long=clamp(1.7+.28*Math.hypot(end.x-from.x,end.z-from.z)+.35*Math.abs(end.yaw-from.yaw),1.7,4.6)
  jump(n);goal=n
  let t=0,before=performance.now()
  const step=()=>{
   if(glide!==mine)return
   const at=performance.now();t=Math.min(1,t+Math.min(.25,(at-before)/1000)/long);before=at
   mine.at=stride(t);place=mine.at<.5?old:n
   if(t<1)requestAnimationFrame(step);else{land();return}
   aim()
  }
  step()
 }
 function land(){if(!glide)return;const n=glide.n;glide=null;place=goal=n;jump(n);aim()}
 addEventListener('touchstart',()=>{touching=true},{passive:true,capture:true})
 for(const k of ['touchend','touchcancel'])addEventListener(k,e=>{touching=e.touches.length>0;if(hand)hand=performance.now()},{passive:true,capture:true})
 for(const k of ['wheel','touchmove'])addEventListener(k,()=>{hand=performance.now()},{passive:true,capture:true})
 addEventListener('keydown',e=>{if(/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key))hand=performance.now()},{capture:true})
 for(const k of ['wheel','touchstart','pointerdown','keydown'])addEventListener(k,()=>{if(!document.documentElement.classList.contains('floating'))trip=null},{passive:true,capture:true})
 function home(){if(glide)return;ahead();aim()}
 function resize(){
  const w=hero.clientWidth,h=hero.clientHeight
  if(!w||!h||w===width&&h===height)return
  width=w;height=h
  renderer.setSize(w,h,false)
  camera.aspect=w/h
  hall.resize(w*renderer.getPixelRatio(),h*renderer.getPixelRatio())
  // Tall screens see higher and lower; the first place stands far enough back for the whole name.
  baseFov=w<h?78:62
  const back=clamp(2.75/(Math.tan(THREE.MathUtils.degToRad(baseFov/2))*w/h),6.6,9.5)
  stops[0].z=back-5.5
  // Narrow screens have the card below: the plaque stands in the middle of what is left, all of it in view.
  Object.assign(stops[ABOUT+1],stand(innerWidth>780?SPOTS[ABOUT]:{...SPOTS[ABOUT],from:[clamp(8.37-1.62/(Math.tan(THREE.MathUtils.degToRad(baseFov/2))*w/h),2.9,5),1.65,1.9],to:[8.37,w<h?1.75:2.5,2.45]}))
  // The sofa too: above the card on phones, whole and below it on upright tablets and tables.
  Object.assign(stops[SEAT+1],stand(innerWidth>780?w<h?{...SPOTS[SEAT],from:[4,1.55,5.95],to:[6.3,1.85,9]}:SPOTS[SEAT]:{...SPOTS[SEAT],from:[4.1,1.5,6],to:w<h?[6.65,.12,9]:[5.8,1,9.3]}))
  aim();for(const k of moves)now[k]=to[k]
  draw();wake()
 }
 const v=new THREE.Vector3(),view=new THREE.Vector3()
 const deep=new THREE.Vector3()
 // The way into the 3D room, one flight of the camera: it lifts off in front of the stairs, glides up over
 // them (never step by step), it is up early, floats over the upper half of them (the slats hang at 4.33) and
 // from there sinks all the way to the door at the end of the gallery, one long wave, gaining a little speed
 // (the owner's wish: never a drop, never slower at the door). While the room loads it slows down before the
 // door (LINGER); as soon as the room is ready (through) it speeds up, the door opens and white light takes over. The steps: build_showroom.py, first riser at z 1.5, 17 of 31 x 16.7 cm, glass at x 5.2.
 const FLIGHT=[[4.55,1.95,-.75],[5.80,2.62,.45],[6.62,3.32,1.85],[6.93,3.76,3.2],[6.99,3.94,4.5],[6.94,3.97,5.7],[6.83,3.90,7.1],[6.76,3.78,8.7],[6.79,3.64,10.3],[6.85,3.54,11.75]].map(p=>new THREE.Vector3(...p))
 const pose={x:0,y:0,z:0,yaw:0,pitch:0},GLIDE=2.7,HURRY=3.7,TOP=3.1,DOOR=5,LINGER=2.6,OPENING=1.35
 // The head of the camera has weight too (operate): it follows the way a little late, leans into a turn and
 // is never held perfectly still while it travels. alive: 0 standing, 1 on a flight.
 const head={yaw:0,pitch:0,roll:0,sway:0,nod:0,lift:0,alive:0,t:0,fresh:true}
 // Waiting before the door while the room gets ready (halt): the live picture stops and the page itself carries
 // it slowly on, outside the script, so the heavy work of the room can never shake it. resume() goes on from
 // exactly the size the picture has reached: held is that size as a zoom, given back on the last metres.
 let hold=null,held=1,from=1,rest=0
 function halt(left){
  const T=1.3,grow=clamp(speed/left*T,.04,.22),steps=Array.from({length:41},(_,i)=>{const t=i*.4;return {transform:'scale('+(1+grow*(1-Math.exp(-t/T))+t*.004).toFixed(5)+')'}})
  canvas.style.transformOrigin='50% 50%'
  hold=canvas.animate(steps,{duration:16000,fill:'forwards'})
 }
 function resume(){
  if(!hold)return
  held=from=new DOMMatrix(getComputedStyle(canvas).transform).a||1;rest=way?way.length-gone:0
  hold.cancel();hold=null;canvas.style.transformOrigin='';head.fresh=false;last=before=performance.now()
  draw();wake()
 }
 let way=null,back=null,gone=0,speed=0,push=0,white=null,hurry=false,gate=0
 const flash=document.createElement('div');flash.className='flash';flash.hidden=true
 const round=a=>((a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI
 function follow(){
  if(back?.path){
   // Out of the room to the tiles (descend): away from the door backwards, then round towards them.
   const e=retreat(back.t),{smoothstep,smootherstep}=THREE.MathUtils,m=smoothstep(back.t,.6,1),end=back.aim
   back.path.getPointAt(e,v)
   for(const k of ['x','y','z'])pose[k]=v[k]+(now[k]-end[k])*m
   const f=back.from,w=smootherstep(e,.13,.86)
   pose.yaw=f.yaw+round(end.yaw-f.yaw)*w+round(now.yaw-end.yaw)*m
   pose.pitch=f.pitch+(end.pitch-f.pitch)*e-.13*Math.sin(Math.PI*smoothstep(e,.12,.95))+(now.pitch-end.pitch)*m
   return
  }
  if(back){
   // One movement from where it stood to its place, which may itself still be moving. From above the
   // stairs it leaves over the glass (over), never through it.
   const f=back.from,o=back.over,e=stride(back.t)
   for(const k of ['x','y','z'])pose[k]=o?(1-e)*(1-e)*f[k]+2*e*(1-e)*o[k]+e*e*now[k]:f[k]+(now[k]-f[k])*e
   pose.pitch=f.pitch+(now.pitch-f.pitch)*e
   pose.yaw=f.yaw+round(now.yaw-f.yaw)*e
   return
  }
  if(!way){Object.assign(pose,{x:now.x,y:now.y,z:now.z,yaw:now.yaw,pitch:now.pitch});return}
  const u=clamp(gone/way.length,0,1)
  way.getPointAt(u,v)
  pose.x=v.x;pose.y=v.y;pose.z=v.z
  // Looks well ahead on the way, so the turn onto the stairs is one wide curve; the end stays level.
  way.getPointAt(Math.min(1,u+.2),deep)
  if(u>.8)deep.addScaledVector(way.getTangentAt(1),(u-.8)*way.length)
  const w=THREE.MathUtils.smootherstep(u,0,way.wide||.34),yaw=Math.atan2(v.x-deep.x,v.z-deep.z),full=2*Math.PI
  // wide: always round the same side, although the turn is close to a half circle.
  pose.yaw=way.from.yaw+(way.turns?turned(way.turns,u):way.wide?((yaw-way.from.yaw+.6)%full+full)%full-.6:round(yaw-way.from.yaw))*w
  pose.pitch=way.from.pitch+(Math.atan2(deep.y-v.y,Math.hypot(deep.x-v.x,deep.z-v.z))*.3-.03-way.from.pitch)*w
 }
 // How far the camera has to turn at each point of a flight, without a jump: followed back from the door, where it is the short way round.
 function turnsOf(c,from){
  const a=[],at=new THREE.Vector3(),on=new THREE.Vector3(),full=2*Math.PI
  for(let i=120;i>=0;i--){
   const u=i/120;c.getPointAt(u,at);c.getPointAt(Math.min(1,u+.2),on);if(u>.8)on.addScaledVector(c.getTangentAt(1),(u-.8)*c.length)
   const t=Math.atan2(at.x-on.x,at.z-on.z)-from;a[i]=i===120?round(t):a[i+1]+round(t-a[i+1])
  }
  return a
 }
 const turned=(a,u)=>{const i=Math.min(119,Math.floor(u*120)),f=u*120-i;return a[i]+(a[i+1]-a[i])*f}
 // The curve without any corner in its bend: a fine line through the points, each one the mean of its neighbours.
 function route(start,points=FLIGHT,turned){
  let line=new THREE.CatmullRomCurve3([start,...points],false,'centripetal').getSpacedPoints(120)
  if(turned)line.reverse()
  for(let n=0;n<3;n++)line=line.map((p,i)=>{
   const r=Math.min(5,i,120-i),m=new THREE.Vector3()
   for(let k=-r;k<=r;k++)m.add(line[i+k])
   return m.divideScalar(2*r+1)
  })
  const c=new THREE.CatmullRomCurve3(line);c.arcLengthDivisions=600;c.length=c.getLength()
  return c
 }
 // The flight itself, dt seconds further. The push grows and fades softly too, so no change of speed is felt as a jolt.
 function fly(dt){
  const left=way.length-gone
  // Like a thing with weight: it spends its speed on the way up and wins it back while it sinks.
  const {smoothstep}=THREE.MathUtils,want=hurry?HURRY-(HURRY-TOP)*smoothstep(gone,3,8)+(DOOR-TOP)*smoothstep(6.5-left,0,5.5):Math.min(GLIDE,Math.max(0,left-LINGER)*.75+.04)
  // The door starts early enough to stand open when the camera arrives; the camera never waits for it.
  if(hurry&&(rest||left/Math.max(speed,1.5)<OPENING+.35))gate=Math.min(1,gate+dt/OPENING)
  push=damp(push,clamp((want-speed)*3,-3,rest?4.2:left<6?2.1:2.8),8,dt)      // off again from its wait: a little brisker
  speed=Math.max(0,speed+push*dt)
  gone=Math.min(way.length,gone+speed*dt)
  if(!hurry){if(way.length-gone<LINGER+.6&&canvas.animate)halt(way.length-gone);return}
  const near=way.length-gone
  if(rest)held=1+(from-1)*smoothstep(near,rest*.12,rest)
  flash.hidden=false;flash.style.opacity=(1-THREE.MathUtils.smoothstep(near,.25,Math.max(2.3,speed*.7))).toFixed(3)
  if(near<.2&&white){const f=white;white=null;f()}
 }
 // From its own place the camera takes the stairs. From the tiles (Product) it flies the way it comes back (RETREAT),
 // over the glass of the stairs; it turns past the far end of the showroom, the shorter way round. From "About us", the sofa and
 // the crest too it always goes in by the door (the owner's wish): the way of the place it is nearest to.
 function goIn(){
  if(calm)return
  back=null;land()
  if(Math.abs(place-ROOM)<.3){way=route(new THREE.Vector3(pose.x,pose.y,pose.z));way.from={...pose};gone=speed=push=rest=0;held=1;hurry=false}
  else if(Math.abs(place-1)<.3){way=route(new THREE.Vector3(pose.x,pose.y,pose.z),[...RETREAT[1].map(p=>new THREE.Vector3(...p)).reverse(),...FLIGHT.slice(-2)]);way.from={...pose};way.wide=.62;gone=speed=push=rest=0;held=1;hurry=false}
  else{
   const p=new THREE.Vector3(pose.x,pose.y,pose.z),near=stops.map((s,i)=>[Math.hypot(s.x-p.x,s.z-p.z),i]).sort((a,b)=>a[0]-b[0])[0][1],points=k=>k.map(q=>new THREE.Vector3(...q))
   const left=above(p)&&p.y>2.4?FLIGHT.filter(q=>q.z>p.z+.8):[]      // called back while it was still over the stairs
   way=route(p,left.length>1?left:near===0?[...points([[2.5,1.74,-1.25]]),...FLIGHT]:near===ROOM?FLIGHT:[...points(RETREAT[near]).reverse(),...FLIGHT.slice(-2)])
   way.from={...pose};way.wide=.62;way.turns=turnsOf(way,pose.yaw);gone=speed=push=rest=0;held=1;hurry=false
  }
  wake()
 }
 // The room is ready: on to the door, wherever the camera is. done() is called when the light fills the picture.
 function through(done){
  if(!way||hurry)return false
  hurry=true;white=done;resume();wake();return true
 }
 function unveil(){if(flash.hidden)return;flash.classList.add('gone');setTimeout(()=>{if(flash.classList.contains('gone')){flash.hidden=true;flash.classList.remove('gone');flash.style.opacity=0}},1000)}
 // Out of the room again. While the room still covers the picture the camera may start where it
 // likes: near the foot of the stairs for its own place, turned to the name for the way home.
 function goOut(home,covered){
  resume();rest=0;if(covered)held=1
  land()
  to.dive=0
  if(covered){
   now.dive=0
   if(home)Object.assign(pose,{x:4.2,y:1.62,z:-.3,yaw:.74,pitch:0})
   else if(way){gone=.2*way.length;follow()}
  }
  if(home){jump(0);walk();trip=null;look.yaw=look.pitch=0;to.zoom=1;aim();for(const k of moves)now[k]=to[k];now.zoom=1}
  // Asked for in the same moment, another place is reached straight from the door (descend).
  if(covered&&!home){leaving=true;queueMicrotask(()=>leaving=false)}
  if(!calm&&(home||way)){
   back={from:{...pose},t:0,long:home?5:2.6,fresh:covered&&!home}
   if(above(pose)){back.over={x:4.6,y:4.0,z:1.6};back.long=home?5.4:4.4}
  }
  if(covered)head.fresh=true
  if(covered)gate=0      // unseen; otherwise the door closes by itself
  hurry=false;white=null;unveil()
  way=null
  wake()
 }
 const above=p=>p.x>5.2&&p.z>1.2
 // From the room to another place, the tiles first (the owner's wish): the picture opens on the door, which closes while the camera
 // draws back from it along the gallery; over the glass of the stairs it turns and comes down to the tiles, the plaque or the sofa.
 const RETREAT={
  0:[[6.85,3.70,9.3],[6.93,3.88,7.1],[6.99,3.94,5.2],[6.90,3.72,3.3],[6.45,3.10,1.6],[5.5,2.40,.2],[4.2,1.92,-.75],[2.4,1.74,-.9]],
  [ROOM]:[[6.85,3.70,9.3],[6.93,3.88,7.1],[6.99,3.94,5.2],[6.90,3.72,3.3],[6.45,3.10,1.6],[5.5,2.40,.2],[4.3,1.92,-.85]],
  1:[[6.85,3.70,9.3],[6.92,3.82,7.7],[6.84,3.87,6.1],[6.12,3.70,4.6],[4.75,3.28,3.1],[2.6,2.62,1.6],[.2,2.0,.1]],
  [ABOUT+1]:[[6.85,3.70,9.3],[6.92,3.82,7.7],[6.84,3.87,6.1],[6.12,3.68,4.6],[4.95,3.18,3.3],[4.32,2.38,2.2]],
  [SEAT+1]:[[6.85,3.70,9.3],[6.92,3.82,7.7],[6.72,3.86,6.3],[5.95,3.70,5.0],[4.85,3.32,4.2],[4.12,2.72,4.2],[4.02,2.05,4.95]]
 }
 let leaving=false
 // A soft start, a longer arrival.
 const retreat=t=>{const p=.32,q=.5,v=1/(1-p/2-q/2);t=clamp(t,0,1);return t<p?v*t*t/(2*p):t<1-q?v*(t-p/2):1-v*(1-t)*(1-t)/(2*q)}
 function descend(n){
  if(!leaving||!RETREAT[n]||calm)return 0
  const end=stops[n],long=6
  // It waits a moment on the door while the room fades away (t below 0).
  back={path:route(new THREE.Vector3(end.x,end.y,end.z),RETREAT[n].map(p=>new THREE.Vector3(...p)).reverse(),true),from:{yaw:Math.PI,pitch:-.03},aim:end,n,t:-.07,long}
  gate=.8;head.fresh=true
  wake()
  return long
 }
 function operate(dt){
  head.t+=dt
  head.alive=damp(head.alive,way||back?1:0,way||back?2.5:1.8,dt);if(head.alive<.004&&!way&&!back)head.alive=0
  if(head.fresh||!head.alive){head.yaw=pose.yaw;head.pitch=pose.pitch;head.roll=0;head.fresh=false}
  else{
   const k=1-Math.exp(-(5+45*(1-head.alive)**2)*dt),turn=round(pose.yaw-head.yaw)*k
   head.yaw+=turn;head.pitch+=(pose.pitch-head.pitch)*k
   head.roll=damp(head.roll,dt?clamp(turn/dt*.028,-.028,.028)*head.alive:0,3,dt)
  }
  const a=head.alive,t=head.t
  head.sway=a*(.0042*Math.sin(t*1.13)+.0026*Math.sin(t*2.07+1.3))
  head.nod=a*(.0034*Math.sin(t*.91+.7)+.0022*Math.sin(t*1.77+2.1))
  head.lift=a*(.010*Math.sin(t*1.31+.4)+.006*Math.sin(t*2.23))
  return a>0
 }
 function draw(){
  if(!ready)return
  camera.fov=2*THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(baseFov/2))/(now.zoom*held*(1+.35*now.dive))))
  if(!head.alive)follow(),operate(0)
  hall.gate(gate)
  camera.rotation.set(head.pitch+head.nod,head.yaw+head.sway,head.roll)
  // A small step to the side with the mouse gives depth.
  camera.position.set(pose.x+Math.cos(pose.yaw)*now.px*.22,pose.y+head.lift+now.py*.10,pose.z-Math.sin(pose.yaw)*now.px*.22)
  // Entering the 3D room (onepage.js): the camera glides forward while the room fades in.
  if(now.dive)camera.position.add(deep.set(0,0,-1.5*now.dive).applyEuler(camera.rotation))
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  crest.rotation.set(-now.py*.1,now.px*.22+spin,0)
  // Turning, it comes forward by as much as its edge swings back, so it never touches the wall; it
  // stays out for the back half of a full turn and returns once, in one calm movement.
  const facing=Math.cos(crest.rotation.y)<0?1:Math.abs(Math.sin(crest.rotation.y))
  const swing=unit*((x1-x0)/2*facing+(y1-y0)/2*Math.abs(Math.sin(crest.rotation.x)))
  crest.position.z=-CREST.y+.06+CREST.depth/2+Math.sqrt(swing*swing+.0016)-.04
  camera.getWorldDirection(view)
  // The crest, the name and the wave stay clear: no mark over their part of the screen.
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(const p of NAMEWALL){
   if(v.copy(p).sub(camera.position).dot(view)<.1)continue
   v.copy(p).project(camera)
   const x=(v.x+1)/2*width,y=(1-v.y)/2*height
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  for(const [n,s] of spots.entries()){
   v.copy(s.point).sub(camera.position)
   const ahead=v.dot(view)>0
   v.copy(s.point).project(camera)
   const x=(v.x+1)/2*width,y=(1-v.y)/2*height
   const shown=ahead&&(!s.late||place>n-.5)&&Math.abs(v.x)<.97&&Math.abs(v.y)<.95&&!(x>l-260&&x<r+260&&y>t-60&&y<b+60)
   s.a.classList.toggle('off',!shown)
   if(shown)s.a.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'
  }
  cast()
  hall.drawMirror(scene,camera)
  renderer.render(scene,camera)
 }
 function tick(time){
  frame=0
  if(hold){if(resting){resting=false;draw()}return}      // only the one sharp picture after the movement, or a new size
  const dt=clamp((time-last)/1000,0,.1);last=time
  if(!rest&&held!==1){held=damp(held,1,3,dt);if(held<1.0004)held=1;else wake()}
  // Only while the camera itself moves; the shine passing over the gold is always drawn sharp.
  const spot=pose.x+pose.y+pose.z+pose.yaw+pose.pitch+now.zoom;if(resting)resting=false;else if(Math.abs(spot-mark)>1e-4)sharp.moving(time-before);mark=spot;before=time
  let busy=false
  if(place!==goal&&!glide&&!trip){place+=clamp(goal-place,-PACE*dt,PACE*dt);if(place>.15)hint.classList.add('done');aim();busy=true}
  for(const [k,speed] of [['x',5],['y',5],['z',5],['yaw',5],['pitch',5],['zoom',7],['px',3.5],['py',3.5],['dive',2.4]]){
   now[k]=calm?to[k]:damp(now[k],to[k],speed,dt)
   if(Math.abs(now[k]-to[k])<.0004)now[k]=to[k];else busy=true
  }
  if(back){back.t+=dt/back.long;back.fresh=false;if(back.t>=1){back=null;aim()}busy=true}
  // Arrived, the flight is over: a later frame (the gleam on the gold) must not bring the light back.
  if(way){if(gone<way.length){fly(dt);busy=true}}
  else if(gate>0){gate=Math.max(0,gate-dt*.9);busy=true}
  if(turning>=0){
   // One slow turn: sets off gently, comes to rest gently.
   turning=Math.min(1,turning+dt/TURN);spin=-2*Math.PI*(1-THREE.MathUtils.smootherstep(turning,0,1))
   if(turning===1){turning=-1;spin=0}
   busy=true
  }
  if(shine>=0){
   shine+=dt/3.2
   gleam.value=-3.4+8.6*Math.min(shine,1)
   if(shine>=1){shine=-1;gleam.value=-9}
   busy=true
  }
  follow();if(operate(dt))busy=true
  draw()
  if(busy)wake()
 }

 const crestHit=new THREE.Raycaster(),ndc=new THREE.Vector2()
 const onCrest=e=>{
  const r=canvas.getBoundingClientRect()
  ndc.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
  crestHit.setFromCamera(ndc,camera)
  const q=crestHit.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),-crest.position.z),v)
  return !!q&&Math.abs(q.x-CREST.x)<CREST.width/2&&Math.abs(q.y-CREST.z)<CREST.width/2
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
  if(dragging&&moved<6&&!calm&&turning<0&&onCrest(e)){turning=0;wake()}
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


 hero.append(canvas,layer,tools,hint);document.body.append(flash)
 ready=true;resize();walk();aim();Object.assign(now,to);draw()
 new ResizeObserver(resize).observe(hero)
 await new Promise(requestAnimationFrame)
 hero.classList.add('live')
 if(!calm){
  shine=0;wake()
  setInterval(()=>{if(visible&&!document.hidden&&shine<0&&turning<0&&!/covered|floating/.test(document.documentElement.className)){shine=0;wake()}},9000)
 }
 window.__hcEntrance={goIn,goOut,through,unveil,get flying(){return !!(back||way)},
  // Under way: nothing heavy may start now (onepage.js, 3d/app.js). Waiting before the door counts as standing.
  // The last half metre before the tiles' place.
  get near(){return back?!!back.path&&back.t>.86:!way&&Math.hypot(now.x-stops[1].x,now.z-stops[1].z)<.5&&Math.abs(now.yaw-stops[1].yaw)<.16},
  get moving(){return !!back||(way?gone<way.length&&(hurry||!hold&&way.length-gone>LINGER+.1):!!trip||!!glide||place!==goal||(turning>=0||shine>=0)&&!document.documentElement.classList.contains('covered')||Math.abs(now.dive-to.dive)>.02||Math.hypot(now.x-to.x,now.z-to.z,now.yaw-to.yaw)>.004)},get gate(){return gate},get holding(){return !!hold},glide:()=>{if(!way){to.dive=1;wake()}},get climb(){return way?gone/way.length:1},crest,turn:a=>{spin=a},now,to,look,goTo,stops,scene,camera,get place(){return place},get going(){return !!trip||!!glide||!!back},spots,renderer,draw,home}
 // Computers: the full pictures, while the visitor looks. Never during a walk, and not while a section or the room is open or wanted.
 if(!small&&!navigator.connection?.saveData){
  const still=async()=>{do await new Promise(go=>setTimeout(go,40));while(!ready||document.hidden||__hcEntrance.moving||/covered|floating|entering/.test(document.documentElement.className))}
  hall.sharpen(still,()=>{resting=true;wake()}).catch(err=>console.warn('Full pictures not loaded',err))
 }
}
