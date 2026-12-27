// /3d: the living room as a real 3D model (Phase 3 prototype).
// Three rooms, loaded when they are asked for: the living room (room1*, from 3d/blender/build_room1.py
// and fix_room1.py: the owner's model 1.blend) the kitchen (kitchen*, build_kitchen.py) and the
// bathroom (bath*, build_bath.py), all baked in Cycles. /3d?room=kitchen or ?room=bath opens one. The products come from
// data/products.json, embedded by build.mjs (the same data as Product and Downloads).
import * as THREE from './vendor/three/build/three.module.js'
import {GLTFLoader} from './vendor/three/examples/jsm/loaders/GLTFLoader.js'
import {load} from './../unpack.js?v=b572e8c8b1'
import {quality,light,ratio} from './../quality.js?v=b572e8c8b1'
import {stone,photo,faces,thumb,picture as fetched,soon,only,ahead,generous} from './../stone.js?v=b572e8c8b1'

const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)]
const started=performance.now()
const view=$('.view'),canvas=$('canvas'),loading=$('.loading')
const mobile=light
const bench=new URLSearchParams(location.search).has('bench')
const stats=window.__hc3d={mobile}
// As high as the menu with the clock above it (--bar, nav.css).
const bar=document.createElement('div');bar.style.cssText='position:fixed;visibility:hidden;pointer-events:none;width:0;height:var(--bar)';document.body.append(bar)

function fail(ar,en,err){
 loading.hidden=false
 stats.failed=true
 loading.innerHTML='<b'+hcLang.text(ar,en)+'</b><a href="/"'+hcLang.text('رجوع للمعرض','Back to the showroom')+'</a>'
 if(err)console.error(err)
}

// ---- Data and choices. A slot is one type on one surface (porcelain on the floor, porcelain on the wall...),
// with the sizes and colours that may go there.
const data=JSON.parse(document.getElementById('hc-data').textContent)
// What the room opens with; a size or colour that is no longer in the data gives way to the middle one.
const FIRST={'porcelain wall':['PORTO-ROUSHAN','120x60'],'porcelain floor':['MARSH-BONE','120x120']}
const key=s=>s.join('x'),madeIn=(p,size)=>!p.sizes||p.sizes.some(s=>key(s)===key(size)),FINISH_NAME={"polished":["ملمّع","Polished"],"matte":["مطفي","Matte"],"carving":["محفور","Carving"],"sugar":["سكري","Sugar"]}      // catalog.mjs, by build.mjs
const slots=data.categories.flatMap(cat=>['wall','floor'].filter(s=>cat.surfaces.includes(s)).map(surface=>{
 const groups=cat.groups.map(g=>({...g,sizes:g.sizes.filter(s=>(cat.only?.[s.join('x')]||surface)===surface)})).filter(g=>g.sizes.length)
 const products=data.products.filter(p=>p.category===cat.id&&(p.only||surface)===surface)
 for(const g of groups)g.sizes=g.sizes.filter(s=>products.some(p=>madeIn(p,s)))
 const sizes=groups.flatMap(g=>g.sizes),[code,size]=FIRST[cat.id+' '+surface]||[]
 return {cat,surface,groups:groups.filter(g=>g.sizes.length),products,tile:Math.max(0,products.findIndex(p=>p.code===code)),size:sizes.find(s=>s.join('x')===size)||sizes[Math.floor(sizes.length/2)]}
})).filter(s=>s.size&&s.products.length)
let wall=slots.findIndex(s=>s.surface==='wall'),ground=slots.findIndex(s=>s.surface==='floor'),active=wall
// both: the same tile on the wall and on the floor. The slot of the wall is the active one, and the floor follows it.
let both=false
const twin=s=>slots.findIndex(o=>o.cat===s.cat&&o.surface!==s.surface)
// What the two surfaces of a type have in common (a size or a colour may be for one of them only).
const shared=s=>{
 const o=slots[twin(s)];if(!o)return null
 const products=s.products.filter(p=>o.products.includes(p)),sizes=s.groups.flatMap(g=>g.sizes).filter(z=>o.groups.some(g=>g.sizes.includes(z))&&products.some(p=>madeIn(p,z)))
 return sizes.length&&products.length?{sizes,products}:null
}

// ---- The stones (stone.js), drawn or from a picture.
const STONE_SIZE=mobile?512:1024
const at=name=>new URL('../stones/'+name,import.meta.url).href
// What lies on a surface: a real tile (its size is known) shows its whole faces, those it is made with; a colour of no fixed
// size is a part of a larger stone. The last few are kept, the rest leave the graphics card. small: from the small pictures.
const stones=new Map()
function stoneOf(p,size,small=false){
 const real=p.image&&p.sizes,key=(small?'small/':'')+(p.image?p.image+(real?size:p.imageWidth):p.rgb.join()+'/'+p.seed)
 if(!stones.has(key))stones.set(key,(async()=>{
  const from=small?'small/':'',imgs=p.image?await Promise.all([fetched(at(from+p.image)),...(real&&p.faces||[]).map(f=>fetched(at(from+f)).catch(err=>{if(err.name==='AbortError')throw err;return null}))]).then(a=>a.filter(Boolean)):[]
  const laid=real?faces(imgs,size,mobile?3e6:8e6):null,texture=new THREE.CanvasTexture(laid?laid.canvas:imgs[0]?photo(imgs[0],p.imageWidth,mobile?1024:2048):stone(p.rgb,p.seed,STONE_SIZE))
  for(const i of imgs)i.close?.()
  texture.colorSpace=THREE.SRGBColorSpace
  texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping
  texture.anisotropy=renderer?Math.min(8,renderer.capabilities.getMaxAnisotropy()):1
  texture.generateMipmaps=true
  texture.minFilter=THREE.LinearMipmapLinearFilter
  texture.userData={code:p.code,small:!!small}
  return {texture,faces:laid?[laid.cols,laid.rows,laid.n]:[0,0,0]}
 })().catch(err=>{stones.delete(key);if(err.name!=='AbortError')console.warn('picture missing',err);throw err}))
 const own=stones.get(key);stones.delete(key);stones.set(key,own)
 return own
}
const filesOf=(p,small)=>!p.image?[]:(p.sizes?[p.image,...(p.faces||[])]:[p.image]).map(f=>at((small?'small/':'')+f))
// The other tiles of the size that is open come while the visitor looks at this one, their small pictures first.
function others(){
 if(parent!==window&&!awaited())return
 const s=slots[active],near=s.products.filter(p=>p.sizes&&madeIn(p,s.size)),n=near.indexOf(s.products[s.tile]),list=[...near.slice(n+1),...near.slice(0,Math.max(0,n))]
 ahead([...list.filter(p=>p.small).flatMap(p=>filesOf(p,true)),...generous()?list.flatMap(p=>filesOf(p)):[]])
}
function tidyStones(){
 const used=[wallMat,floorMat].map(m=>m.userData.uniforms.uTileMap.value)
 for(const [k,own] of stones){if(stones.size<=5)break;own.then(o=>{if(!used.includes(o.texture)){stones.delete(k);o.texture.dispose()}},()=>{})}
}
// The picture of a button.
const marbles=new Map()
const face=p=>{
 if(p.small)return Promise.resolve(at('small/'+p.image))
 if(p.image)return thumb(at(p.image))
 const k=p.rgb.join()+'/'+p.seed;if(!marbles.has(k))marbles.set(k,Promise.resolve().then(()=>stone(p.rgb,p.seed,128).toDataURL()))
 return marbles.get(k)
}

// ---- Renderer
let renderer
try{
 renderer=new THREE.WebGLRenderer({canvas,antialias:!mobile||devicePixelRatio<2,powerPreference:'high-performance'})
}catch(err){
 fail('متصفحك لا يدعم WebGL، فلا يمكن عرض الغرف ثلاثية الأبعاد.','Your browser does not support WebGL, so the 3D rooms cannot be shown.',err)
 throw err
}
renderer.setPixelRatio(ratio(mobile?1.5:2))
renderer.outputColorSpace=THREE.SRGBColorSpace
// AgX with the exposure of the source scene (1.07 stops), so the room looks as it does in Blender.
renderer.toneMapping=THREE.AgXToneMapping
renderer.toneMappingExposure=Math.pow(2,1.07)
const scene=new THREE.Scene()
// Behind the walls stands the colour of the walls, so no seam between two surfaces shows; the
// bright sky stands outside the window only.
scene.background=new THREE.Color(0x4a443c)
let salonSky
{
 const c=document.createElement('canvas');c.width=4;c.height=256
 const pen=c.getContext('2d'),g=pen.createLinearGradient(0,0,0,256)
 g.addColorStop(0,'#f8f4ea');g.addColorStop(.52,'#f3ecdd');g.addColorStop(.66,'#d9d2c4');g.addColorStop(1,'#b9b1a1')
 pen.fillStyle=g;pen.fillRect(0,0,4,256)
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace
 const sky=salonSky=new THREE.Mesh(new THREE.PlaneGeometry(9,3.65),new THREE.MeshBasicMaterial({map:t}))
 // No higher than the window needs: above it the sky shone through the corner of the walls.
 t.repeat.y=.73;sky.position.set(-3.6,.925,.9);sky.rotation.y=Math.PI/2;scene.add(sky)
}
const camera=new THREE.PerspectiveCamera(68,1,0.05,30)
// Where the visitor stands in each room (three.js axes: Blender (x, y, z) is (x, z, -y); the same points
// as EYE in the Blender files), the first look, the look at the floor, and where its light comes from. The living
// room is seen from its rear left corner, turned 45 degrees (the owner's wish), so that both seats are in the
// picture; across: the width of the look in degrees, kept on every shape of screen (fit).
const ROOMS={
 salon:{title:['الصالة ثلاثية الأبعاد','The living room in 3D'],short:['الصالة','living room'],intro:['اختر بلاط الجدار الرئيسي أو الأرضية، وشوفه بالصالة مباشرة.','Choose a tile for the main wall or the floor and see it in the living room at once.'],eye:[-2.35,1.6,4.75],home:{yaw:-.76,pitch:-.09,fov:68,across:86},floor:{yaw:-.76,pitch:-.42,fov:68,across:86},lamp:[5.02,1.55,5.18],sun:[-2.6,1.6,1],lift:.5,furniture:1.3},
 // lift: more light where the room is dim (the half away from the window).
 kitchen:{title:['المطبخ ثلاثي الأبعاد','The kitchen in 3D'],short:['المطبخ','kitchen'],intro:['اختر بلاط الجدار أو الأرضية، وشوفه بالمطبخ مباشرة.','Choose a tile for the wall or the floor and see it in the kitchen at once.'],eye:[1.15,1.5,2.75],home:{yaw:.5,pitch:-.1,fov:62},floor:{yaw:.42,pitch:-.52,fov:66},lamp:[-.15,2.8,-.9],sun:[-2.8,1.75,-.85],lift:0,furniture:1},
 bath:{title:['الحمّام ثلاثي الأبعاد','The bathroom in 3D'],short:['الحمّام','bathroom'],intro:['اختر بلاط الجدار أو الأرضية، وشوفه بالحمّام مباشرة.','Choose a tile for the wall or the floor and see it in the bathroom at once.'],eye:[.42,1.5,1.75],home:{yaw:.2,pitch:-.13,fov:70},floor:{yaw:.1,pitch:-.6,fov:70},lamp:[.1,2.45,-.4],sun:[.37,1.9,-2.3],lift:0,furniture:1}
}
const fit=v=>v.across?{...v,fov:clamp(2*Math.atan(Math.tan(v.across*Math.PI/360)/camera.aspect)*180/Math.PI,56,80)}:v
let room=ROOMS[new URLSearchParams(location.search).get('room')]?new URLSearchParams(location.search).get('room'):'salon'
const EYE=new THREE.Vector3(...ROOMS[room].eye);let HOME=ROOMS[room].home,FLOOR_VIEW=ROOMS[room].floor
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
 const top=full?0:Math.max(0,bar.offsetHeight-v.top)
 const beside=p.left>v.left+40
 free={w:full||!beside?w:p.left-v.left,h:(full||beside?h:p.top-v.top)-top}
 camera.aspect=free.w/free.h
 if(HOME.across&&!tween&&yaw===HOME.yaw&&pitch===HOME.pitch)camera.fov=fit(HOME).fov      // the tablet was turned: still the whole look
 camera.setViewOffset(free.w,free.h,0,-top,w,h)
 aim()
}
new ResizeObserver(resize).observe(view)

// ---- Tile shader: tile size (cm), grout width (cm) and colour, layout (straight or half
// offset), roughness (matte or polished). Every tile reads its own part of the stone texture.
// Both bakes hold Cycles' diffuse light in scene units, scaled into 8 bits by the factor saved
// in the glTF extras; 1 means as rendered in Blender.
const LIGHTMAP_EXPOSURE=1
function tileMaterial(roughness,polished){
 const uniforms={
  uTileMap:{value:null},
  uTile:{value:new THREE.Vector2(80,80)},
  uGrout:{value:0.3},
  uGroutColor:{value:new THREE.Color('#cbc3b3')},
  uPattern:{value:0},
  uLift:{value:0},
  uFaces:{value:new THREE.Vector3()},uTurn:{value:0},uShine:{value:1},
  uMirror:{value:null},uPlace:{value:new THREE.Matrix4()}
 }
 const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness,metalness:0})
 m.userData.uniforms=uniforms
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader='varying vec2 vTileUv;uniform mat4 uPlace;varying vec4 vMirror;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n\tvTileUv=vec2(uv.x,1.0-uv.y)*100.0;').replace('#include <project_vertex>','#include <project_vertex>\n\tvMirror=uPlace*modelMatrix*vec4(transformed,1.0);')
  shader.fragmentShader='varying vec2 vTileUv;varying vec4 vMirror;uniform sampler2D uMirror;\nuniform sampler2D uTileMap;\nuniform vec2 uTile;\nuniform float uGrout;\nuniform vec3 uGroutColor;\nuniform float uPattern,uLift,uTurn,uShine;\nuniform vec3 uFaces;\n'+shader.fragmentShader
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
	vec2 gradX=dFdx(cm*perCm),gradY=dFdy(cm*perCm);
	// A real tile: its whole face, one of those it is made with (uFaces: columns, rows, how many), some of them turned
	// around as they are laid. uTurn: the tile lies along the wall while its picture stands upright.
	if(uFaces.x>0.5){
		vec2 grid=uFaces.xy,q=local/uTile,dX=dFdx(cm)/uTile,dY=dFdy(cm)/uTile;
		if(uTurn>0.5){q=vec2(q.y,1.0-q.x);dX=vec2(dX.y,-dX.x);dY=vec2(dY.y,-dY.x);}
		if(fract(jitter.x*5.7+jitter.y*9.1)>0.5){q=1.0-q;dX=-dX;dY=-dY;}
		if(uTile.x==uTile.y&&fract(jitter.x*11.3+jitter.y*2.9)>0.5){q=vec2(q.y,1.0-q.x);dX=vec2(dX.y,-dX.x);dY=vec2(dY.y,-dY.x);}
		float pick=min(floor(fract(jitter.y*3.7+jitter.x*1.9)*uFaces.z),uFaces.z-1.0);
		stoneUv=(vec2(mod(pick,grid.x),grid.y-1.0-floor(pick/grid.x))+mix(vec2(0.004),vec2(0.996),vec2(q.x,1.0-q.y)))/grid;
		gradX=vec2(dX.x,-dX.y)/grid;gradY=vec2(dY.x,-dY.y)/grid;
	}
	vec4 stoneTexel=textureGrad(uTileMap,stoneUv,gradX,gradY);
	// Neighbouring tiles differ a little, as in one batch of real stone.
	float batch=0.965+0.07*fract(jitter.x*7.3+jitter.y*3.1);
	diffuseColor.rgb*=mix(stoneTexel.rgb*batch,uGroutColor,grout);`)
   // Grout lines are matte whatever the tile finish (map_fragment runs first, same scope).
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n\troughnessFactor=mix(roughnessFactor,0.9,grout);')
   // Baked lightmap = diffuse light; the environment map only adds reflections.
   .replace('#include <lights_fragment_maps>',THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );','').replace('* lightMapIntensity;','* lightMapIntensity*(1.0+uLift*exp(-8.0*dot(lightMapTexel.rgb,vec3(0.333))));'))
  if(polished)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
	vec2 seenAt=vMirror.xy/vMirror.w,wide=vec2(1.6)/vec2(textureSize(uMirror,0));
	vec3 seen=textureLod(uMirror,seenAt,1.0).rgb*0.28;
	for(int i=0;i<8;i++){float a=float(i)*0.7854+0.39;seen+=textureLod(uMirror,seenAt+vec2(cos(a),sin(a))*wide*(i%2==0?1.0:2.2),1.4).rgb*0.09;}
	float bare=1.0-saturate(dot(normalize(vNormal),normalize(vViewPosition)));
	outgoingLight+=min(seen,vec3(2.5))*uShine*(0.045+0.75*pow(bare,4.0))*(1.0-0.85*grout);
	#include <opaque_fragment>`)
 }
 m.customProgramCacheKey=()=>'hc-tile'+(polished?'-polished':'')
 return m
}
const wallMat=tileMaterial(0.42),floorMat=tileMaterial(0.12,!mobile)

// How each finish takes the light: [wall, floor] roughness, and how much of the room the floor mirrors.
const FINISH={polished:[.3,.12,1],matte:[.62,.58,.16],carving:[.6,.55,.2],sugar:[.55,.5,.26]}
// The small picture lies there at once when the line is slow, and the whole one takes its place.
function applyTiles(material,{products,tile,size}){
 const p=products[tile],turn=material.userData.turn=(material.userData.turn||0)+1,mine=()=>turn===material.userData.turn
 const button=()=>document.querySelector('#samples [data-code="'+p.code+'"]')
 const put=({texture,faces})=>{
  if(!mine())return      // another was chosen meanwhile
  const u=material.userData.uniforms,[wall,ground,shine]=FINISH[p.finish]||[.42,.12,1]
  u.uTileMap.value=texture;u.uFaces.value.set(...faces);u.uTurn.value=+(size[0]!==size[1]);u.uShine.value=shine
  material.roughness=material===wallMat?wall:ground
  u.uTile.value.set(size[0],size[1])
  // Joints in a deeper tone of the stone (lighter on dark stones), so the chosen size reads clearly.
  const rgb=p.rgb,k=rgb[0]>110?.68:1.7
  u.uGroutColor.value.setRGB(...rgb.map(c=>Math.min(1,c/255*k)),THREE.SRGBColorSpace)
  tidyStones();needsRender=true
 }
 const wait=setTimeout(()=>{if(mine())button()?.classList.add('late')},250)
 return soon(stoneOf(p,size),p.small&&(()=>stoneOf(p,size,true)),put,came=>{
  clearTimeout(wait);button()?.classList.remove('late')
  if(!came&&mine())hcLang.put($('#code'),'النت ضعيف، اضغطها مرة ثانية','Slow connection, press it again')
 }).catch(()=>{})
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

// ---- Furniture. Its picture holds colour and light, too coarse for threads or pores; the structure of
// each material comes from a small tiling picture (3d/blender/make_detail.py: red light and dark,
// green and blue relief) laid over it at its real size, and a soft shine of the room on top.
// size: metres per repeat; tone, relief: strength; along: the axis the grain of the wood follows.
const DETAIL={boucle:'3d/detail/boucle.webp?v=988fcb08ae',pile:'3d/detail/pile.webp?v=885d539b07',weave:'3d/detail/weave.webp?v=58b173dbfb',plaster:'3d/detail/plaster.webp?v=0f46f00751',oak:'3d/detail/oak.webp?v=201585ecc9',travertine:'3d/detail/travertine.webp?v=7461dc5b91'}
const KINDS={
 boucle:{detail:'boucle',size:.46,tone:1,relief:.9,rough:.95,shine:.2},pile:{detail:'pile',size:.62,tone:1,relief:.8,rough:1,shine:0},
 weave:{detail:'weave',size:.34,tone:.8,relief:.5,rough:.95,shine:.15},travertine:{detail:'travertine',size:.62,tone:1,relief:.6,rough:.32,shine:1},
 plaster:{detail:'plaster',size:.9,tone:1,relief:1,rough:.9,shine:.2,form:1},ceiling:{detail:'plaster',size:1.7,tone:.35,relief:.18,rough:1,shine:0},
 oak:{detail:'oak',size:.8,tone:.6,relief:.35,rough:.36,shine:.9,along:'z'},wood:{detail:'oak',size:.8,tone:.6,relief:.35,rough:.36,shine:1,along:'x'},
 // Kitchen: lacquered fronts, walnut with upright grain, stone top, dark steel, black glass.
 lacquer:{detail:'plaster',size:.5,tone:.10,relief:.05,rough:.42,shine:.9},grain:{detail:'oak',size:.75,tone:1.15,relief:.4,rough:.42,shine:.45,along:'y'},stone:{detail:'plaster',size:.35,tone:.35,relief:.03,rough:.2,shine:1},
 steel:{rough:.3,shine:.7},glass:{rough:.07,shine:1},flat:{rough:1,shine:0},
 ceramic:{rough:.45,shine:.6},satin:{rough:.4,shine:.6},plain:{rough:.75,shine:.5}
}
const SOFA=['i2stay0041','i2stay0042','i2stay0043','i2stay0044','i2stay0046','i2stay0047']
const real=[],details={}
const PLANES={x:['q.zy','0.0,dx.b,dx.g','q.xz','dy.g,0.0,dy.b','q.xy','dz.g,dz.b,0.0'],y:['q.yz','0.0,dx.g,dx.b','q.xz','dy.g,0.0,dy.b','q.yx','dz.b,dz.g,0.0'],z:['q.zy','0.0,dx.b,dx.g','q.zx','dy.b,0.0,dy.g','q.xy','dz.g,dz.b,0.0']}      // how the picture lies on faces across x, y and z
function furnitureMaterial(kind,map,strength,side,place){
 if(kind==='gap')return new THREE.MeshBasicMaterial({color:0x060505})      // joints and toe-kick
 const {detail,size=1,tone=0,relief=0,rough,shine,along='x',form=0}=KINDS[kind]||KINDS.plain
 const m=new THREE.MeshStandardMaterial({color:0,emissive:new THREE.Color(strength,strength,strength),emissiveMap:map,roughness:rough,metalness:0,side})
 m.userData.shine=shine;real.push(m)
 if(!detail)return m
 const uniforms={uDetail:{value:details[detail]},uSize:{value:size},uTone:{value:tone},uRelief:{value:relief},uForm:{value:form},uLamp:{value:new THREE.Vector3(...place.lamp)},uSun:{value:new THREE.Vector3(...place.sun)}},P=PLANES[along]
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,uniforms)
  sh.vertexShader='varying vec3 vPlace;varying vec3 vOut;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n\tvPlace=(modelMatrix*vec4(transformed,1.0)).xyz;vOut=mat3(modelMatrix)*objectNormal;')
  sh.fragmentShader='uniform sampler2D uDetail;uniform float uSize,uTone,uRelief,uForm;uniform vec3 uLamp,uSun;varying vec3 vPlace;varying vec3 vOut;\n'+sh.fragmentShader
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
	vec3 flat_=normalize(vOut)*faceDirection,part=pow(abs(flat_),vec3(6.0));part/=part.x+part.y+part.z;
	vec3 q=vPlace/uSize;
	vec3 dx=texture2D(uDetail,${P[0]}).rgb*2.0-1.0,dy=texture2D(uDetail,${P[2]}).rgb*2.0-1.0,dz=texture2D(uDetail,${P[4]}).rgb*2.0-1.0;
	vec3 bent=normalize(flat_+uRelief*(part.x*vec3(${P[1]})+part.y*vec3(${P[3]})+part.z*vec3(${P[5]})));
	normal=normalize((viewMatrix*vec4(bent,0.0)).xyz);
	// Which way the light comes from here: the paper lamp, the window and the bright ceiling.
	vec3 lamp=uLamp-vPlace,sun=uSun-vPlace;
	vec3 from=normalize(lamp/(0.4+dot(lamp,lamp))*1.6+normalize(sun)*0.6+vec3(0.0,0.45,0.0));
	float structure=max(0.0,1.0+uTone*(part.x*dx.r+part.y*dy.r+part.z*dz.r))*clamp((0.6+0.4*dot(bent,from))/(0.6+0.4*dot(flat_,from)),0.3,1.8);
	// The raked waves of the plaster disc (it looks towards -z) are finer than the baked light.
	structure*=mix(1.0,(0.45+0.55*dot(flat_,from))/max(0.05,0.45+0.55*dot(vec3(0.0,0.0,-1.0),from)),uForm*step(0.3,-flat_.z));`)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n\ttotalEmissiveRadiance*=structure;')
 }
 m.customProgramCacheKey=()=>'hc-furniture-'+along
 return m
}

// ---- Load the rooms. Each one keeps its model, light map and reflections; the two tile materials are shared.
const rooms={}
// Behind the showroom this page prepares itself while the visitor looks at the showroom. Every step that holds
// the browser up for a moment first waits until the showroom's camera stands (standing), so no walk ever stutters.
const nextFrame=()=>new Promise(go=>{const late=setTimeout(go,60);requestAnimationFrame(()=>{clearTimeout(late);go()})})
canvas.addEventListener('webglcontextrestored',()=>location.reload())      // the pictures were let go (bitmap)
const walking=()=>{try{return parent!==window&&!!parent.__hcEntrance?.moving}catch{return false}}
const awaited=()=>{try{return parent.document.documentElement.classList.contains('covered')}catch{return true}}
let patience=12000      // in all, once the visitor waits for the room, so it always arrives
async function standing(){
 if(!walking()&&(parent===window||awaited()))return new Promise(go=>setTimeout(go))      // the visitor waits: no pauses
 await nextFrame();while(walking()&&patience>0){const at=performance.now();await nextFrame();if(awaited())patience-=performance.now()-at}}
const model=async url=>{const file=await load(url,standing);await standing();return new GLTFLoader().parseAsync(file,'')}
// Pictures are unpacked outside the script (ImageBitmap), and let go once the graphics card has them.
const bitmap=async(url,flip)=>{
 if(!self.createImageBitmap){const t=await new THREE.TextureLoader().loadAsync(url);t.flipY=flip;return t}
 const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status)
 const b=await createImageBitmap(await r.blob(),{imageOrientation:flip?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'})
 const t=new THREE.Texture(b);t.flipY=false;t.onUpdate=()=>{t.onUpdate=null;b.close()};t.needsUpdate=true
 return t
}
const picture=async url=>{const t=await bitmap(url,false);t.colorSpace=THREE.SRGBColorSpace;return t}
const loadDetails=()=>loadDetails.once??=Promise.all(Object.entries(DETAIL).map(async([name,url])=>{const t=details[name]=await bitmap(url,true);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(mobile?4:8,renderer.capabilities.getMaxAnisotropy())}))
// Approximate reflections: one cube map of the room from the eye position, blurred by PMREM.
function reflections(group,surfaces,eye){
 const target=new THREE.WebGLCubeRenderTarget(mobile?128:256,{type:THREE.HalfFloatType}),cube=new THREE.CubeCamera(0.05,30,target)
 const others=Object.values(rooms).filter(x=>x.group.visible);for(const x of others)x.group.visible=false
 cube.position.set(...eye);group.visible=true;surfaces.Floor.visible=false
 cube.update(renderer,scene)
 surfaces.Floor.visible=true;for(const x of others)x.group.visible=true
 const pmrem=new THREE.PMREMGenerator(renderer),env=pmrem.fromCubemap(target.texture).texture
 pmrem.dispose();target.dispose()
 for(const m of real.splice(0)){m.envMap=env;m.envMapIntensity=m.userData.shine;m.needsUpdate=true}
 return env
}
async function finish(gltf,surfaces,lightMap,name,file){
 const missing=['Floor','Walls'].filter(n=>!surfaces[n])
 if(missing.length)throw Error(file+': missing '+missing.join(', '))
 for(const n of ['Floor','Walls'])surfaces[n].material=n==='Walls'?wallMat:floorMat
 scene.add(gltf.scene)
 const light=n=>(surfaces[n].userData.hc_lightmap_intensity||1)*Math.PI*LIGHTMAP_EXPOSURE      // the light map is irradiance; three.js divides by pi
 rooms[name]={group:gltf.scene,floor:surfaces.Floor,lightMap,wall:light('Walls'),ground:light('Floor'),env:null}
 // The pictures go to the graphics card and the shaders are built first, so taking the reflections is light work.
 dress(name);await upload(gltf.scene)
 const probe=new THREE.WebGLCubeRenderTarget(1,{type:THREE.HalfFloatType});renderer.setRenderTarget(probe);const built=build(gltf.scene);renderer.setRenderTarget(null)
 await built;probe.dispose();await standing()
 dress(name);rooms[name].env=reflections(gltf.scene,surfaces,ROOMS[name].eye);dress(name)
}
// One picture in each frame.
const sent=new WeakSet()
async function upload(group){
 const seen=new Set(Object.values(details))
 group.traverse(o=>{for(const m of [o.material].flat())if(m)for(const v of [...Object.values(m),...Object.values(m.userData?.uniforms||{}).map(u=>u.value)])if(v?.isTexture&&v.image&&!v.isRenderTargetTexture)seen.add(v)})
 for(const t of seen)if(!sent.has(t)){await standing();sent.add(t);renderer.initTexture(t)}
}
const build=what=>renderer.extensions.has('KHR_parallel_shader_compile')?renderer.compileAsync(what,camera,scene):Promise.resolve(renderer.compile(what,camera,scene))
// Gives the tiles the light and the reflections of one room, and shows only that room.
function dress(name){
 const R=rooms[name]
 for(const [n,x] of Object.entries(rooms))x.group.visible=n===name
 salonSky.visible=name==='salon'
 for(const [m,k,shine] of [[wallMat,R.wall,.5],[floorMat,R.ground,gloss?0:1]]){
  if(!m.lightMap||!m.envMap!==!R.env)m.needsUpdate=true
  m.userData.uniforms.uLift.value=ROOMS[name].lift;m.lightMap=R.lightMap;m.lightMapIntensity=k;m.envMap=R.env;m.envMapIntensity=shine
 }
}
// What a flat mirror shows: the room seen from the spot behind it. at, normal: the plane; place: where
// a point of the plane lies in the picture.
function reflector(at,normal,target,place){
 const eye=new THREE.PerspectiveCamera(),plane=new THREE.Plane(),clip=new THREE.Vector4(),q=new THREE.Vector4()
 const back=p=>p.addScaledVector(normal,-2*(p.dot(normal)-at.dot(normal))),turn=v=>v.addScaledVector(normal,-2*v.dot(normal))
 return (camera,...hide)=>{
  camera.updateMatrixWorld()      // it may have turned since the last picture
  const m=camera.matrixWorld,p=new THREE.Vector3().setFromMatrixPosition(m),look=new THREE.Vector3(0,0,-1).transformDirection(m)
  if(p.dot(normal)<=at.dot(normal))return
  eye.position.copy(back(p.clone()));eye.up.copy(turn(new THREE.Vector3(0,1,0).transformDirection(m)));eye.lookAt(back(p.clone().add(look)))
  eye.near=camera.near;eye.far=camera.far;eye.updateMatrixWorld();eye.projectionMatrix.copy(camera.projectionMatrix);eye.projectionMatrix.elements[8]*=-1      // the picture's centre is moved beside the panel: mirrored, to the other side
  place.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse)
  // The near plane lies in the mirror, so nothing behind it gets into the picture.
  plane.setFromNormalAndCoplanarPoint(normal,at).applyMatrix4(eye.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
  const e=eye.projectionMatrix.elements;q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(q))
  e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1-.001;e[14]=clip.w
  for(const o of hide)o.visible=false
  renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,eye);renderer.setRenderTarget(null)
  for(const o of hide)o.visible=true
 }
}
// The mirror over the washstand.
function silver(mesh,room3){
 const size=mobile?512:1024,target=new THREE.WebGLRenderTarget(size,size,{type:THREE.HalfFloatType,samples:mobile?2:4}),at=new THREE.Vector3(),normal=new THREE.Vector3(),place=new THREE.Matrix4()
 mesh.geometry.computeBoundingBox();mesh.geometry.boundingBox.getCenter(at);mesh.localToWorld(at)
 const corner=i=>mesh.localToWorld(new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,i))
 normal.crossVectors(corner(1).sub(corner(0)),corner(2).sub(corner(0))).normalize();if(normal.dot(room3)<normal.dot(at))normal.negate()
 mesh.material=new THREE.ShaderMaterial({
  uniforms:{uView:{value:target.texture},uPlace:{value:place}},
  vertexShader:'uniform mat4 uPlace;varying vec4 vAt;void main(){vec4 w=modelMatrix*vec4(position,1.0);vAt=uPlace*w;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'uniform sampler2D uView;varying vec4 vAt;\nvoid main(){gl_FragColor=vec4(texture2DProj(uView,vAt).rgb*vec3(.93,.95,.94),1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'})
 const show=reflector(at,normal,target,place)
 mesh.onBeforeRender=(renderer,scene,camera)=>{if(!renderer.getRenderTarget())show(camera,mesh)}
}
// Polished floor: on computers the tiles show the room itself, a little soft; phones keep the cube map.
const gloss=mobile?null:{target:new THREE.WebGLRenderTarget(1024,640,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),place:floorMat.userData.uniforms.uPlace.value}
if(gloss){gloss.show=reflector(new THREE.Vector3(),new THREE.Vector3(0,1,0),gloss.target,gloss.place);floorMat.userData.uniforms.uMirror.value=gloss.target.texture}
function draw(){
 if(gloss&&rooms[room])gloss.show(camera,rooms[room].floor)
 renderer.render(scene,camera)
}
// Shower glass: nearly nothing but the shine of the room.
const pane=()=>{const m=new THREE.MeshStandardMaterial({color:0xdfeeea,transparent:true,opacity:.07,roughness:.03,metalness:0,side:THREE.DoubleSide,depthWrite:false});m.userData.shine=1.3;real.push(m);return m}
// Kitchen and bathroom: a glb, the light of the tiles, the furniture in one picture (small for phones),
// and what stands outside the window.
const FILES={
 kitchen:['3d/kitchen.glb?v=829f59b7a9','3d/kitchen-lightmap.webp?v=741861aea7','3d/kitchen-decor.webp?v=adad178051','3d/kitchen-decor-s.webp?v=ad6941d242','3d/kitchen-garden.webp?v=18d72976a2','3d/kitchen-garden-s.webp?v=3702a32ae8'],
 bath:['3d/bath.glb?v=6454c710c7','3d/bath-lightmap.webp?v=0718cf50c3','3d/bath-decor.webp?v=f208dae4a9','3d/bath-decor-s.webp?v=600d1aa63d']
}
async function loadBaked(name){
 const [glb,light,large,small,garden,garden2]=FILES[name]
 const [gltf,lightMap,decor,outside]=await Promise.all([model(glb),picture(light),picture(mobile?small:large),garden&&picture(mobile?garden2:garden),loadDetails()])
 lightMap.channel=1;decor.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 const surfaces={}
 gltf.scene.updateMatrixWorld(true)
 gltf.scene.traverse(o=>{
  if(!o.isMesh)return
  surfaces[o.name]=o
  const furniture=[o,o.parent].find(n=>n.name==='Decor')
  if(furniture)o.material=furnitureMaterial(o.material.name.slice(2),decor,furniture.userData.hc_decor_intensity||1,THREE.FrontSide,ROOMS[name])
  else if(o.name==='Garden'){outside.anisotropy=8;o.material=new THREE.MeshBasicMaterial({map:outside,color:new THREE.Color(1.25,1.25,1.25)})}
  else if(o.name==='Glass')o.material=pane()
  else if(o.name==='Mirror')silver(o,new THREE.Vector3(...ROOMS[name].eye))
 })
 await prepared;await finish(gltf,surfaces,lightMap,name,name+'.glb')
}
// The clock high on the wall across from the visitor: a photograph of it from exactly this spot, with its
// shadow on the marble (3d/blender/clock.py), and over it two hands that show the real time.
function clock(face,strip,light){
 const g=new THREE.Group(),col=new THREE.Color(light,light,light),wide=1.62
 g.name='Clock';g.position.set(2.2002,3.18,3.415);g.rotation.y=-Math.PI/2      // its front looks into the room, x to the visitor's right
 face.flipY=strip.flipY=false;for(const t of [face,strip])t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 const plane=(w,h,u0,u1)=>{const p=new THREE.PlaneGeometry(w,h),uv=p.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,u0+uv.getX(i)*(u1-u0),1-uv.getY(i));return p}
 const look=(map,color,opacity=1)=>new THREE.MeshBasicMaterial({map,color,transparent:true,opacity,depthWrite:false})
 const body=new THREE.Mesh(plane(wide,wide,0,1),look(face,col));body.position.z=.004;body.renderOrder=3;g.add(body)
 const turn=[]
 // Each hand: its shadow a little lower on the face and the rays, then the hand itself.
 for(const [k,z] of [[0,.082],[1,.090]])for(const shadow of [true,false]){
  const hand=new THREE.Group(),m=new THREE.Mesh(plane(.06,.48,(k+(shadow?2:0))/4,(k+(shadow?3:1))/4),shadow?look(strip,new THREE.Color(0,0,0),.55):look(strip,new THREE.Color(.62,.62,.62)))
  m.position.y=-.095+.24;m.renderOrder=shadow?4+k:6+k;hand.add(m);hand.position.set(shadow?.004:0,shadow?-.014:0,shadow?z-.012:z);g.add(hand);turn.push([hand,k])
 }
 const set=()=>{const d=new Date(),m=d.getMinutes()+d.getSeconds()/60;for(const [hand,k] of turn)hand.rotation.z=k?-Math.PI*m/30:-Math.PI*(d.getHours()%12+m/60)/6;needsRender=true}
 set();setInterval(()=>{if(!document.hidden&&room==='salon')set()},15000)
 return g
}
async function loadSalon(){
 const surfaces={}
 const [gltf,lightMap,folds,decor,dial,hands]=await Promise.all([
  model('3d/room1.glb?v=d6bdc94caa'),
  picture('3d/room1-lightmap.webp?v=0f0be75e15'),
  picture('3d/room1-curtain.webp?v=7c92a48425'),
  // The furniture of the calm corner, colour and light in one picture.
  picture(mobile?'3d/room1-decor-s.webp?v=0955a612a6':'3d/room1-decor.webp?v=916bdc7578'),
  picture('3d/room1-clock.webp?v=c112c93b7b'),picture('3d/room1-hands.webp?v=6fa6609456'),
  loadDetails()
 ])
 // Everything that is not tiled: colour and light baked together (4K on computers, 2K on phones).
 const bake=await picture(mobile?'3d/room1-bake-2k.webp?v=e3a4b53128':'3d/room1-bake.webp?v=f6d26efd04')
 lightMap.channel=folds.channel=1
 bake.anisotropy=decor.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 gltf.scene.traverse(o=>{
  if(!o.isMesh)return
  surfaces[o.name]=o
  // One part for each material (M_boucle, M_wood...).
  const furniture=[o,o.parent].find(n=>n.name==='Decor')
  if(furniture){o.material=furnitureMaterial(o.material.name.slice(2),decor,(furniture.userData.hc_decor_intensity||1)*ROOMS.salon.furniture,THREE.FrontSide,ROOMS.salon);return}
  if(o.userData.hc_baked){
   const k=(o.userData.hc_bake_intensity||1)*LIGHTMAP_EXPOSURE
   if(SOFA.includes(o.name)&&o.geometry.attributes.normal){o.material=furnitureMaterial('weave',bake,k,THREE.DoubleSide,ROOMS.salon);return}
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
 })
 gltf.scene.add(clock(dial,hands,(surfaces.Walls.userData.hc_clock_intensity||.08)*ROOMS.salon.furniture*2.2))
 await prepared;await finish(gltf,surfaces,lightMap,'salon','room1.glb')
}
// From room to room: the last view stays as a picture that slowly moves closer while the next room is
// fetched and prepared (it runs outside the script, so it never stutters), then melts into the new room.
const veil=document.createElement('canvas'),passing=document.createElement('div')
veil.className='veil';veil.hidden=true;passing.className='passing';passing.hidden=true;passing.setAttribute('role','status');view.append(veil);view.parentElement.append(passing)
let label=0,sorry=false
function leave(name){
 clearTimeout(label);sorry=false;passing.style.left=free.w/2+'px';passing.innerHTML='<span'+hcLang.text('ننتقل إلى '+ROOMS[name].short[0],'Going to the '+ROOMS[name].short[1])+'</span><i></i>'
 label=setTimeout(()=>{passing.hidden=!!rooms[name]},250)
 if(!veil.hidden&&!veil.classList.contains('out'))return
 draw();veil.width=canvas.width;veil.height=canvas.height;veil.getContext('2d').drawImage(canvas,0,0)
 veil.className='veil';veil.hidden=false;veil.style.transformOrigin=free.w/2+'px 50%';veil.getBoundingClientRect();veil.classList.add('closer')
}
// Gets a room ready before it is shown: its pictures go to the graphics card one in each frame, then its
// shaders are built, so that nothing stands still meanwhile (the showroom may be walking behind this page).
async function warm(){await upload(rooms[room].group);await standing();await build(scene);await standing()}
const painted=()=>new Promise(go=>{setTimeout(go,120);requestAnimationFrame(()=>requestAnimationFrame(go))})
async function arrive(name){
 camera.fov=fit(HOME).fov+9;aim();await warm();draw();await painted()
 if(sorry)sorry=false;else{clearTimeout(label);passing.hidden=true}
 if(wanted!==name)return
 veil.classList.add('out');look(HOME,1700);setTimeout(()=>{if(veil.classList.contains('out'))veil.hidden=true},1000)
}
// Shows a room; the first time its files are fetched.
let wanted=room
async function enter(name){
 wanted=name;all('#room button').forEach((b,i)=>press(b,Object.keys(ROOMS)[i]===name))
 hcLang.put($('h1'),...ROOMS[name].title);hcLang.put($('.intro'),...ROOMS[name].intro)
 const first=!stats.firstFrameMs
 if(first)hcLang.put(loading,'جارٍ تحميل '+ROOMS[name].short[0]+'…','Loading the '+ROOMS[name].short[1]+'…');else leave(name)
 if(!rooms[name]){
  if(!first)await painted()
  loads[name]??=(name==='salon'?loadSalon():loadBaked(name))
  try{await loads[name]}catch(e){
   loads[name]=null
   if(first)throw e
   // The connection dropped: stay in the room that is open, say so for a moment.
   console.warn('room not loaded',name);if(wanted!==name)return
   enter(room);clearTimeout(label);passing.innerHTML='<span'+hcLang.text('تعذّر تحميل '+ROOMS[name].short[0]+'. جرّب مرة ثانية.','The '+ROOMS[name].short[1]+' could not be loaded. Try again.')+'</span>';passing.hidden=false
   label=setTimeout(()=>{passing.hidden=true},4000);sorry=true;return
  }
 }
 if(wanted!==name){dress(rooms[wanted]?wanted:room);return}
 room=name;stats.room=name;dress(name);tween=null
 EYE.set(...ROOMS[name].eye);HOME=ROOMS[name].home;FLOOR_VIEW=ROOMS[name].floor
 camera.position.copy(EYE);({yaw,pitch}=HOME);camera.fov=fit(HOME).fov;aim()
 if(!first)await arrive(name)
}
const loads={}

// ---- Panel (mirrors vr/vr.js)
const press=(b,v)=>b.setAttribute('aria-pressed',String(v))
// One button for each type, on a line of their own; with one type there is nothing to choose.
$('#material').innerHTML=data.categories.map(c=>'<button type="button"'+hcLang.text(c.name,c.en)+'</button>').join('')
$('#material').hidden=data.categories.length<2
$('.panel').classList.toggle('many',data.categories.length>1);document.documentElement.classList.toggle('manyKinds',data.categories.length>1)
// The slot of a type on the surface that is open now.
const slotOf=cat=>slots.findIndex(s=>s.cat===cat&&s.surface===slots[active].surface)
function update(){
 samples()
 const {size,tile,cat,surface,products}=slots[active]
 only([wall,ground].flatMap(i=>filesOf(slots[i].products[slots[i].tile])))
 const laid=Promise.all([applyTiles(wallMat,slots[wall]),applyTiles(floorMat,slots[ground])])
 all('#material button').forEach((b,i)=>{press(b,data.categories[i]===cat);b.disabled=slotOf(data.categories[i])<0})
 all('#surface button').forEach((b,i)=>{press(b,i===(both?0:surface==='wall'?1:2));if(!i)b.disabled=!shared(slots[active])})
 all('#samples button').forEach(b=>press(b,+b.dataset.n===tile))
 all('#sizes button').forEach(b=>press(b,b.textContent===size.join(' × ')))
 const f=FINISH_NAME[products[tile].finish];hcLang.put($('#code'),f?f[0]:'',f?f[1]:'')
 $('.summary').innerHTML='<span>'+hcLang.t(products[tile].name,products[tile].en)+'</span><span><bdi dir="ltr">'+size.join(' × ')+'</bdi> '+hcLang.t('سم','cm')+'</span>'
 Promise.all([wall,ground].map(i=>{const s=slots[i],p=s.products[s.tile];return stoneOf(p,s.size)})).then(others,()=>{})
 return laid
}
hcLang.on(update)
// What lies on the wall and on the floor now (for the tests).
window.__hcShown=()=>wallMat.userData.uniforms.uTileMap.value?.userData
window.__hcSeen=()=>[wallMat,floorMat].map(m=>m.userData.uniforms.uTileMap.value?.image.width+'x'+m.userData.uniforms.uFaces.value.z)
window.__hcLaid=()=>[wall,ground].map(i=>slots[i].size.join('x')+' '+slots[i].products[slots[i].tile].code)
function select(i,two=false){
 const alike=two&&shared(slots[i])
 both=Boolean(alike)
 if(both){
  // The tile that is open now goes on the two surfaces; what cannot gives way to the first that can.
  const from=slots[i];if(from.surface==='floor')i=twin(from)
  const s=slots[i],p=from.products[from.tile]
  s.size=alike.sizes.includes(from.size)?from.size:alike.sizes[0]
  s.tile=s.products.indexOf(alike.products.includes(p)?p:alike.products[0]);ground=twin(s)
 }
 active=i;if(slots[i].surface==='wall')wall=i;else ground=i
 $('#sizes').replaceChildren()
 for(const {label,en,sizes:every} of slots[i].groups){
  const sizes=both?every.filter(z=>alike.sizes.includes(z)):every;if(!sizes.length)continue
  const div=document.createElement('div')
  div.innerHTML='<div class="row"'+hcLang.text(label,en)+'</div><div class="grid '+(sizes.every(([l,w])=>l!==w)?'':'square')+'"></div>'
  for(const size of sizes){
   const b=document.createElement('button')
   b.dir='ltr';b.textContent=size.join(' × ')
   b.onclick=()=>{slots[active].size=size;update()}
   div.lastChild.append(b)
  }
  $('#sizes').append(div)
 }
 return update()
}
// The tiles made in the size that is open. A size takes away what is not made in it, and the first that is takes its place.
let shownFor=''
function samples(){
 const s=slots[active],alike=both&&shared(s),fits=p=>madeIn(p,s.size)&&(!alike||alike.products.includes(p))
 if(!fits(s.products[s.tile]))s.tile=s.products.findIndex(fits)
 if(both){const o=slots[ground];o.size=s.size;o.tile=o.products.indexOf(s.products[s.tile])}
 const now=active+'/'+both+'/'+s.size;if(now===shownFor)return
 shownFor=now;$('#samples').replaceChildren()
 s.products.forEach((p,n)=>{
  if(!fits(p))return
  const b=document.createElement('button')
  b.dataset.n=n;b.dataset.code=p.code
  b.innerHTML='<i></i><span'+hcLang.text(p.name,p.en)+'</span>'
  b.firstChild.style.backgroundColor='rgb('+p.rgb+')'
  face(p).then(url=>{b.firstChild.style.backgroundImage='url('+url+')'}).catch(()=>{})
  b.onclick=()=>{slots[active].tile=n;update()}
  $('#samples').append(b)
 })
}
let tween=null
function look(to,ms=450){
 to=fit(to)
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
stats.arrive=()=>{setTimeout(others,1500);yaw=HOME.yaw+.22;pitch=HOME.pitch;camera.fov=Math.max(82,fit(HOME).fov+9);aim();draw();look(slots[active].surface==='floor'?FLOOR_VIEW:HOME,2200)}
// "Try it in the room" on the tiles of the showroom: the room shows the tile chosen there, its type, its size and its
// colour (code; without it the colour stays). On the wall and the floor together, or on the one that size is made for.
stats.choose=({type,size,code})=>{
 const fits=s=>s.cat.id===type&&s.groups.some(g=>g.sizes.some(z=>z.join('x')===size))
 const i=[slots.findIndex(s=>s.surface==='wall'&&fits(s)),slots.findIndex(fits)].find(n=>n>=0)
 if(i===undefined)return false
 const s=slots[i],n=s.products.findIndex(p=>p.code===code)
 s.size=s.groups.flatMap(g=>g.sizes).find(z=>z.join('x')===size);if(n>=0)s.tile=n
 active=i;if(s.surface==='wall')wall=i;else ground=i
 const two=shared(s)?.sizes.includes(s.size)
 prepared.then(()=>select(active,two))
 return true
}
const focus=()=>look(slots[active].surface==='floor'?FLOOR_VIEW:HOME)
all('#material button').forEach((b,i)=>b.onclick=()=>{const to=slotOf(data.categories[i]);if(to>=0&&to!==active){select(to,both);focus()}})
all('#surface button').forEach((b,i)=>b.onclick=()=>{if(i)select(i===1?wall:ground);else select(active,true);focus()})

// ---- Looking around: drag to turn, wheel or pinch to zoom (field of view). The camera
// stays at the eye position, so it can never leave the room.
const pointers=new Map()
let drag=null,pinch=null
const zoom=f=>{camera.fov=clamp(f,32,80);aim()}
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
 stage.classList.toggle('full',on);stage.closest('main').classList.toggle('filled',on)
 fullBtn.setAttribute('aria-pressed',String(on))
 hcLang.name(fullBtn,...(on?['الخروج من ملء الشاشة','Leave full screen']:['ملء الشاشة','Full screen']))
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
let frames=0,benchStart=0,drawn=0,resting=false
const sharp=quality(renderer,()=>{},()=>{resting=needsRender=true})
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
 if(resting)resting=false;else sharp.moving(now-drawn)
 drawn=now
 draw()
}

all('#room button').forEach((b,i)=>b.onclick=()=>{const name=Object.keys(ROOMS)[i];if(name!==wanted)enter(name).catch(err=>fail('تعذّر تحميل الغرفة. أعد تحميل الصفحة.','The room could not be loaded. Reload the page.',err))})
resize()
// The panel and the two stones the room opens with; on a slow line the small ones do for the door to open.
const prepared=(async()=>{await standing();await select(active)})()
// The graphics card finishes its first pictures after the script is done with them: the camera of the showroom
// must not set off again before that.
async function drawnBy(){
 const gl=renderer.getContext(),mark=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),since=performance.now();gl.flush()
 while(gl.clientWaitSync(mark,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()-since<4000)await new Promise(go=>setTimeout(go,8))
 gl.deleteSync(mark)
}
enter(room).then(warm).then(async()=>{
 draw();await drawnBy();draw();await drawnBy()
 stats.firstFrameMs=Math.round(performance.now()-started)
 stats.pixelRatio=renderer.getPixelRatio()
 loading.hidden=true
 console.info('3D: room ready in '+stats.firstFrameMs+' ms')
 requestAnimationFrame(frame)
}).catch(err=>fail('تعذّر تحميل الغرفة ثلاثية الأبعاد. أعد تحميل الصفحة.','The 3D room could not be loaded. Reload the page.',err))
