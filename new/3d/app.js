// /3d: the living room as a real 3D model (Phase 3 prototype).
// room1.glb, room1-bake*.webp and room1-lightmap.webp come from 3d/blender/build_room1.py
// (the owner's model 1.blend, baked in Cycles); the products from
// data/products.json, embedded by build.mjs (the same data as Product and Downloads).
import * as THREE from 'three'
import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js'

const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)]
const started=performance.now()
const view=$('.view'),canvas=$('canvas'),loading=$('.loading')
const mobile=matchMedia('(max-width:780px),(pointer:coarse)').matches
const bench=new URLSearchParams(location.search).has('bench')
const stats=window.__hc3d={mobile}

function fail(message,err){
 loading.hidden=false
 stats.failed=true
 loading.innerHTML='<b>'+message+'</b><a href="/">رجوع للمعرض</a>'
 if(err)console.error(err)
}

// ---- Data and choices (0 porcelain wall, 1 porcelain floor, 2 ceramic wall)
const data=JSON.parse(document.getElementById('hc-data').textContent)
const category=id=>data.categories.find(c=>c.id===id)
const slotCats=[category('porcelain'),category('porcelain'),category('ceramic')]
const slotProducts=slotCats.map(c=>data.products.filter(p=>p.category===c.id))
const slotName=slot=>slotCats[slot].name+' '+(slot===1?'أرضي':'جداري')
// Defaults are scene settings, checked against the data.
const defaults=[{code:'TEST-P01',size:[160,80]},{code:'TEST-P02',size:[80,80]},{code:'TEST-C01',size:[90,30]}]
const hasSize=(slot,[l,w])=>slotCats[slot].groups.some(g=>g.sizes.some(s=>s[0]===l&&s[1]===w))
const settings=defaults.map(({code,size},slot)=>{
 let tile=slotProducts[slot].findIndex(p=>p.code===code)
 if(tile<0){console.warn('3D: الخامة الافتراضية '+code+' ('+slotName(slot)+') غير موجودة في data/products.json');tile=0}
 if(!hasSize(slot,size)){console.warn('3D: المقاس الافتراضي '+size.join(' × ')+' ('+slotName(slot)+') غير موجود في data/products.json');size=slotCats[slot].groups[0].sizes[0]}
 return {tile,size}
})
let active=0,wall=0

// ---- Marble texture from rgb + seed. Copied from stone() in vr/vr.js (same algorithm, so
// TEST-P01 here is the same stone as in the former VR 360, _archive/vr-360); keep the two in step. size > 512 draws the
// same pattern at a higher resolution (coordinates are scaled back to the 512 grid), so the
// stone stays sharp up close.
const STONE_SIZE=mobile?512:1024
function stone(rgb,seed,size=512){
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
const stones=new Map()
function stoneOf(p){
 const key=p.rgb.join()+'/'+p.seed
 if(!stones.has(key)){
  const c=stone(p.rgb,p.seed,STONE_SIZE),texture=new THREE.CanvasTexture(c)
  // Small copy for the sample buttons.
  const thumb=document.createElement('canvas');thumb.width=thumb.height=128
  thumb.getContext('2d').drawImage(c,0,0,128,128)
  texture.colorSpace=THREE.SRGBColorSpace
  texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping
  texture.anisotropy=renderer?Math.min(8,renderer.capabilities.getMaxAnisotropy()):1
  texture.generateMipmaps=true
  texture.minFilter=THREE.LinearMipmapLinearFilter
  stones.set(key,{texture,url:thumb.toDataURL()})
 }
 return stones.get(key)
}

// ---- Renderer
let renderer
try{
 renderer=new THREE.WebGLRenderer({canvas,antialias:!mobile||devicePixelRatio<2,powerPreference:'high-performance'})
}catch(err){
 fail('متصفحك لا يدعم WebGL، فلا يمكن عرض الصالة ثلاثية الأبعاد.',err)
 throw err
}
renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.5:2))
renderer.outputColorSpace=THREE.SRGBColorSpace
// AgX with the exposure of the source scene (1.07 stops), so the room looks as it does in Blender.
renderer.toneMapping=THREE.AgXToneMapping
renderer.toneMappingExposure=Math.pow(2,1.07)
const scene=new THREE.Scene()
// Behind the walls stands the colour of the walls, so no seam between two surfaces shows; the
// bright sky stands outside the window only.
scene.background=new THREE.Color(0x4a443c)
{
 const c=document.createElement('canvas');c.width=4;c.height=256
 const pen=c.getContext('2d'),g=pen.createLinearGradient(0,0,0,256)
 g.addColorStop(0,'#f8f4ea');g.addColorStop(.52,'#f3ecdd');g.addColorStop(.66,'#d9d2c4');g.addColorStop(1,'#b9b1a1')
 pen.fillStyle=g;pen.fillRect(0,0,4,256)
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace
 const sky=new THREE.Mesh(new THREE.PlaneGeometry(9,3.65),new THREE.MeshBasicMaterial({map:t}))
 // No higher than the window needs: above it the sky shone through the corner of the walls.
 t.repeat.y=.73;sky.position.set(-3.6,.925,.9);sky.rotation.y=Math.PI/2;scene.add(sky)
}
const camera=new THREE.PerspectiveCamera(68,1,0.05,30)
// Eye height 1.6 m, mid-room, looking at the wall behind the sofa (three.js z = -0.58).
// Same point as EYE in build_room1.py (Blender (x, y, z) is three.js (x, z, -y)).
const EYE=new THREE.Vector3(0,1.6,3.3),HOME={yaw:0,pitch:-0.08,fov:68},FLOOR_VIEW={yaw:0,pitch:-0.7,fov:68}
camera.position.copy(EYE)
let yaw=HOME.yaw,pitch=HOME.pitch,needsRender=true
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
function aim(){
 pitch=clamp(pitch,-1.1,1.0)
 camera.rotation.set(pitch,yaw,0,'YXZ')
 camera.updateProjectionMatrix()
 needsRender=true
}
let free={w:1,h:1}
function resize(){
 const w=view.clientWidth,h=view.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h,false)
 // The picture fills the window, and its middle sits in the part that the glass menu and the
 // glass panel (beside it, or below it on phones) leave free.
 const v=view.getBoundingClientRect(),p=$('.panel').getBoundingClientRect(),full=!!view.closest('.full')
 const top=full?0:Math.max(0,parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar'))-v.top)
 const beside=p.left>v.left+40
 free={w:full||!beside?w:p.left-v.left,h:(full||beside?h:p.top-v.top)-top}
 camera.aspect=free.w/free.h
 camera.setViewOffset(free.w,free.h,0,-top,w,h)
 aim()
}
new ResizeObserver(resize).observe(view)

// ---- Tile shader: tile size (cm), grout width (cm) and colour, layout (straight or half
// offset), roughness (matte or polished). Every tile reads its own part of the stone texture.
// Both bakes hold Cycles' diffuse light in scene units, scaled into 8 bits by the factor saved
// in the glTF extras; 1 means as rendered in Blender.
const LIGHTMAP_EXPOSURE=1
function tileMaterial(roughness){
 const uniforms={
  uTileMap:{value:null},
  uTile:{value:new THREE.Vector2(80,80)},
  uGrout:{value:0.3},
  uGroutColor:{value:new THREE.Color('#cbc3b3')},
  uPattern:{value:0}
 }
 const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness,metalness:0})
 m.userData.uniforms=uniforms
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader='varying vec2 vTileUv;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n\tvTileUv=vec2(uv.x,1.0-uv.y)*100.0;')
  shader.fragmentShader='varying vec2 vTileUv;\nuniform sampler2D uTileMap;\nuniform vec2 uTile;\nuniform float uGrout;\nuniform vec3 uGroutColor;\nuniform float uPattern;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`
	vec2 cm=vTileUv;
	float row=floor(cm.y/uTile.y);
	float shift=uPattern*0.5*uTile.x*mod(row,2.0);
	float col=floor((cm.x+shift)/uTile.x);
	vec2 local=vec2(cm.x+shift-col*uTile.x,cm.y-row*uTile.y);
	float edge=min(min(local.x,uTile.x-local.x),min(local.y,uTile.y-local.y));
	float aa=max(fwidth(cm.x),fwidth(cm.y))*0.75;
	// A grout line thinner than a pixel (far away) is drawn one pixel wide but fainter, in
	// proportion, instead of breaking into dashes.
	float halfW=max(uGrout*0.5,aa);
	float grout=(1.0-smoothstep(halfW-aa,halfW+aa,edge))*min(1.0,uGrout*0.5/halfW);
	// Each tile reads one unbroken region of the stone: the stone is not seamless, so the
	// region must never wrap past the texture edge (that showed as a cut inside the tile).
	// Tiles bigger than the stone at its natural scale (1.7 x 1.8 px per cm, as in the former VR 360, _archive/vr-360)
	// get it scaled down to fit, keeping the aspect.
	vec2 perCm=vec2(1.7,1.8)/512.0;
	vec2 span=uTile*perCm;
	float fit=min(1.0,0.999/max(span.x,span.y));
	perCm*=fit;span*=fit;
	vec2 jitter=fract(sin(vec2(col*127.1+row*311.7,col*269.5+row*183.3))*43758.5453);
	vec2 stoneUv=local*perCm+jitter*(1.0-span);
	// Gradients from the continuous coordinate so mip level stays right at tile edges.
	vec4 stoneTexel=textureGrad(uTileMap,stoneUv,dFdx(cm*perCm),dFdy(cm*perCm));
	// Neighbouring tiles differ a little, as in one batch of real stone.
	float batch=0.965+0.07*fract(jitter.x*7.3+jitter.y*3.1);
	diffuseColor.rgb*=mix(stoneTexel.rgb*batch,uGroutColor,grout);`)
   // Grout lines are matte whatever the tile finish (map_fragment runs first, same scope).
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n\troughnessFactor=mix(roughnessFactor,0.9,grout);')
   // Baked lightmap = diffuse light; the environment map only adds reflections.
   .replace('#include <lights_fragment_maps>',THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );',''))
 }
 m.customProgramCacheKey=()=>'hc-tile'
 return m
}
const wallMat=tileMaterial(0.42),floorMat=tileMaterial(0.12)

function applyTiles(material,slot){
 const {tile,size}=settings[slot]
 const u=material.userData.uniforms
 u.uTileMap.value=stoneOf(slotProducts[slot][tile]).texture
 u.uTile.value.set(size[0],size[1])
 // Joints in a deeper tone of the stone (lighter on dark stones), so the chosen size reads clearly.
 const rgb=slotProducts[slot][tile].rgb,k=rgb[0]>110?.62:1.7
 u.uGroutColor.value.setRGB(...rgb.map(c=>Math.min(1,c/255*k)),THREE.SRGBColorSpace)
 needsRender=true
}

// ---- Linen for the curtain: uneven warp and weft threads, one repeat = 25 cm.
function linen(){
 const n=512,c=document.createElement('canvas');c.width=c.height=n
 const pen=c.getContext('2d');let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 pen.fillStyle='#ebe7de';pen.fillRect(0,0,n,n)
 for(let i=0;i<5200;i++){
  const down=rnd()<.62,x=Math.floor(rnd()*n),y=Math.floor(rnd()*n),l=20+rnd()*150
  pen.fillStyle=(rnd()<.5?'rgba(96,80,60,':'rgba(255,252,244,')+(.05+rnd()*.12)+')'
  for(const d of [0,-n])down?pen.fillRect(x,y+d,1,l):pen.fillRect(x+d,y,l,1)
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,4)
 t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 return t
}

// ---- Load the room
const surfaces={}
async function load(){
 const [gltf,lightMap,folds,decor]=await Promise.all([
  new GLTFLoader().loadAsync('3d/room1.glb?v=7c1b5738cb'),
  new THREE.TextureLoader().loadAsync('3d/room1-lightmap.webp?v=031f2d8b98'),
  new THREE.TextureLoader().loadAsync('3d/room1-curtain.webp?v=eee0425f09'),
  // The furniture of the calm corner, colour and light in one picture.
  new THREE.TextureLoader().loadAsync(mobile?'3d/room1-decor-s.webp?v=e4c661a6fa':'3d/room1-decor.webp?v=d0df0e65bc'),
 ])
 // Everything that is not tiled: colour and light baked together (4K on computers, 2K on phones).
 const bake=await new THREE.TextureLoader().loadAsync(mobile?'3d/room1-bake-2k.webp?v=e3a4b53128':'3d/room1-bake.webp?v=f6d26efd04')
 for(const t of [lightMap,bake,folds,decor]){t.flipY=false;t.colorSpace=THREE.SRGBColorSpace}
 lightMap.channel=folds.channel=1
 bake.anisotropy=decor.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 const missing=[]
 gltf.scene.traverse(o=>{
  if(!o.isMesh)return
  surfaces[o.name]=o
  if(o.name==='Decor'){const k=o.userData.hc_decor_intensity||1;o.material=new THREE.MeshBasicMaterial({map:decor,color:new THREE.Color(k,k,k)});return}
  if(o.userData.hc_baked){
   const k=(o.userData.hc_bake_intensity||1)*LIGHTMAP_EXPOSURE
   o.material=new THREE.MeshBasicMaterial({map:bake,color:new THREE.Color(k,k,k),side:THREE.DoubleSide})
   return
  }
  if(o.name==='Sheer'){
   // A thin voile: the window stays visible through it.
   o.material=new THREE.MeshBasicMaterial({map:linen(),lightMap:folds,lightMapIntensity:(o.userData.hc_lightmap_intensity||1)*Math.PI,side:THREE.DoubleSide,transparent:true,opacity:.62,depthWrite:false})
   return
  }
  if(o.name==='CurtainRail'){o.material=new THREE.MeshBasicMaterial({color:0x0b0a09});return}
  if(o.name==='Curtain'){
   o.material=new THREE.MeshBasicMaterial({color:new THREE.Color(1.12,1,.82),map:linen(),lightMap:folds,lightMapIntensity:(o.userData.hc_lightmap_intensity||1)*Math.PI,side:THREE.DoubleSide})
   return
  }
  // The lightmap is irradiance; three.js divides by pi in the diffuse term.
  o.material=o.name==='Walls'?wallMat:floorMat
  o.material.lightMap=lightMap
  o.material.lightMapIntensity=(o.userData.hc_lightmap_intensity||1)*Math.PI*LIGHTMAP_EXPOSURE
 })
 for(const name of ['Floor','Walls'])if(!surfaces[name])missing.push(name)
 if(missing.length)throw Error('room1.glb: missing '+missing.join(', '))
 scene.add(gltf.scene)

 // Approximate reflections: one cube map of the room from the eye position, blurred by PMREM.
 const target=new THREE.WebGLCubeRenderTarget(mobile?128:256,{type:THREE.HalfFloatType})
 const cube=new THREE.CubeCamera(0.05,30,target)
 cube.position.copy(EYE)
 surfaces.Floor.visible=false
 cube.update(renderer,scene)
 surfaces.Floor.visible=true
 const pmrem=new THREE.PMREMGenerator(renderer)
 const env=pmrem.fromCubemap(target.texture).texture
 pmrem.dispose();target.dispose()
 floorMat.envMap=env;floorMat.envMapIntensity=1
 wallMat.envMap=env;wallMat.envMapIntensity=0.5
 floorMat.needsUpdate=wallMat.needsUpdate=true
}

// ---- Panel (mirrors vr/vr.js)
const press=(b,v)=>b.setAttribute('aria-pressed',String(v))
function update(){
 const {size,tile}=settings[active]
 if(active!==1)wall=active
 applyTiles(wallMat,wall)
 applyTiles(floorMat,1)
 all('#material button').forEach((b,i)=>{press(b,i===Number(active===2));b.disabled=active===1&&!slotCats[i?2:0].surfaces.includes('floor')})
 all('#surface button').forEach((b,i)=>press(b,i===Number(active===1)))
 all('#samples button').forEach((b,i)=>press(b,i===tile))
 all('#sizes button').forEach(b=>press(b,b.textContent===size.join(' × ')))
 $('#code').textContent=slotProducts[active][tile]?.code||''
 $('.summary').innerHTML=slotName(active)+' · <bdi dir="ltr">'+size.join(' × ')+'</bdi> سم'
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
let tween=null
function look(to,ms=450){
 const from={yaw,pitch,fov:camera.fov},t0=performance.now()
 const turn=((to.yaw-from.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI
 tween=now=>{
  const k=Math.min(1,(now-t0)/ms),e=ms>450?1-(1-k)**4:k*(2-k)
  yaw=from.yaw+turn*e;pitch=from.pitch+(to.pitch-from.pitch)*e;camera.fov=from.fov+(to.fov-from.fov)*e
  aim()
  if(k===1)tween=null
 }
}
// Called by the showroom as it fades into this room: the camera comes to rest from a step back.
stats.arrive=()=>{yaw=HOME.yaw+.22;pitch=HOME.pitch;camera.fov=82;aim();renderer.render(scene,camera);look(HOME,2200)}
const focus=()=>look(active===1?FLOOR_VIEW:HOME)
all('#material button').forEach((b,i)=>b.onclick=()=>{if(b.disabled)return;if((active===2)!==Boolean(i)){select(i?2:0);focus()}})
all('#surface button').forEach((b,i)=>b.onclick=()=>{select(i===1?1:wall);focus()})

// ---- Looking around: drag to turn, wheel or pinch to zoom (field of view). The camera
// stays at the eye position, so it can never leave the room.
const pointers=new Map()
let drag=null,pinch=null
const zoom=f=>{camera.fov=clamp(f,32,75);aim()}
view.onpointerdown=e=>{
 tween=null
 pointers.set(e.pointerId,[e.clientX,e.clientY])
 view.setPointerCapture(e.pointerId)
 if(pointers.size===2){const [a,b]=[...pointers.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),fov:camera.fov};drag=null}
 else drag={x:e.clientX,y:e.clientY,yaw,pitch}
}
view.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return
 pointers.set(e.pointerId,[e.clientX,e.clientY])
 if(pinch&&pointers.size===2){const [a,b]=[...pointers.values()];zoom(pinch.fov*pinch.d/Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])));return}
 if(!drag)return
 const k=camera.fov*Math.PI/180/free.h
 yaw=drag.yaw+(e.clientX-drag.x)*k
 pitch=drag.pitch+(e.clientY-drag.y)*k
 aim()
}
const release=e=>{pointers.delete(e.pointerId);pinch=null;drag=null;if(pointers.size===1){const [p]=pointers.values();drag={x:p[0],y:p[1],yaw,pitch}}}
view.onpointerup=view.onpointercancel=release
view.addEventListener('wheel',e=>{e.preventDefault();tween=null;zoom(camera.fov+e.deltaY*0.03)},{passive:false})
$('#reset').onclick=focus
$('#left').onclick=()=>look({yaw:yaw+Math.PI/4,pitch,fov:camera.fov})
$('#right').onclick=()=>look({yaw:yaw-Math.PI/4,pitch,fov:camera.fov})
$('#plus').onclick=()=>zoom(camera.fov-6)
// Full screen for the 3D view only: the stage always covers the page at once (that is all
// iPhone Safari allows), and the browser's real full screen is asked for on top where it
// exists. Esc, or the button again, leaves.
const stage=view.closest('.stage')||view.parentElement,fullBtn=$('#full')
function setFull(on){
 stage.classList.toggle('full',on)
 fullBtn.setAttribute('aria-pressed',String(on))
 fullBtn.setAttribute('aria-label',on?'الخروج من ملء الشاشة':'ملء الشاشة')
 resize()
}
fullBtn.onclick=()=>{
 const on=!stage.classList.contains('full')
 setFull(on)
 if(on&&stage.requestFullscreen)stage.requestFullscreen().catch(()=>{})
 else if(!on&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&stage.classList.contains('full'))setFull(false);else resize()})
addEventListener('keydown',e=>{if(e.key==='Escape'&&stage.classList.contains('full'))setFull(false)})
$('#minus').onclick=()=>zoom(camera.fov+6)
view.onkeydown=e=>{
 const turn={ArrowLeft:0.08,ArrowRight:-0.08}[e.key],tilt={ArrowUp:0.06,ArrowDown:-0.06}[e.key]
 if(turn===undefined&&tilt===undefined)return
 e.preventDefault();tween=null;yaw+=turn||0;pitch+=tilt||0;aim()
}

// ---- Render on demand; ?bench turns the camera for 10 s and reports the frame rate.
let frames=0,benchStart=0
function frame(now){
 requestAnimationFrame(frame)
 if(tween)tween(now)
 if(bench&&stats.firstFrameMs){
  if(!benchStart)benchStart=now
  const t=(now-benchStart)/1000
  if(t<10){yaw=HOME.yaw+Math.sin(t*0.8)*1.4;pitch=-0.1+Math.sin(t*0.5)*0.25;aim();frames++}
  else if(!stats.fps){stats.fps=Math.round(frames/t*10)/10;console.info('3D bench: '+stats.fps+' fps over '+t.toFixed(1)+' s, pixel ratio '+renderer.getPixelRatio())}
 }
 if(!needsRender)return
 needsRender=false
 renderer.render(scene,camera)
}

select(0)
resize()
load().then(()=>{
 renderer.compile(scene,camera)
 renderer.render(scene,camera)
 stats.firstFrameMs=Math.round(performance.now()-started)
 stats.pixelRatio=renderer.getPixelRatio()
 loading.hidden=true
 console.info('3D: room ready in '+stats.firstFrameMs+' ms')
 requestAnimationFrame(frame)
}).catch(err=>fail('تعذّر تحميل الصالة ثلاثية الأبعاد. أعد تحميل الصفحة.',err))
