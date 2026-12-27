// Loads the showroom built in Blender (home/source/build_showroom.py): geometry packed in
// showroom.bin, baked light, 4K stone pictures, and a floor that mirrors the room.
import * as THREE from './../3d/vendor/three/build/three.module.js'
import {load} from './../unpack.js?v=c34354a6ce'

const WARM=new THREE.Color(1,.64,.33)
// Same surfaces as MAT in build_showroom.py. stone: picture; repeat: its size in metres is
// already in the UVs. lit: glows from behind. gain: brightens dark surfaces a little.
const SURFACES={
 cream:{stone:'cream',rough:.12},noir:{stone:'noir',rough:.07},creamwall:{stone:'cream',rough:.2},emerald:{stone:'emerald',rough:.12,gain:2},
 white:{stone:'white',rough:.15},onyx:{stone:'onyx',rough:.15},amber:{stone:'amber',rough:.12},
 whitelit:{stone:'white',rough:.15,lit:.3},onyxlit:{stone:'onyx',rough:.15,lit:.55},creamlit:{stone:'cream',rough:.15,lit:.32},
 wood:{stone:'wood',rough:.45,gain:1.9},dark:{color:[.040,.027,.019],rough:.6},plaster:{color:[.70,.58,.42],rough:.8},
 // Real plants: colour and relief pictures, light per vertex.
 fern:{leaf:'fern',rough:.42,gain:1.7},calathea:{leaf:'calathea',rough:.34,gain:1.7},anthurium:{leaf:'anthurium',rough:.3,gain:1.7},
 // Marble steps, lit per vertex too.
 step:{leaf:true,stone:'white',rough:.13,gain:1,solid:true},door:{leaf:'walnut',rough:.32,gain:1.6,solid:true},amberball:{leaf:true,stone:'amber',rough:.1,gain:1,solid:true},
 // The plaque of "About us" (plaque.js writes on it).
 plaque:{leaf:true,stone:'emerald',rough:.16,gain:.6,solid:true},
 // Cloth: one neutral picture of wool boucle, tinted.
 boucle:{leaf:'boucle',tint:[1.12,.98,.78],rough:.95,gain:1.15,solid:true},velvet:{leaf:'boucle',tint:[.035,.20,.12],rough:.85,gain:1.6,solid:true},
 // Potting soil in the planter.
 earth:{leaf:'earth',rough:1,gain:1.5,solid:true},
 // Vases, in the same way: glazed ceramic and brass.
 ceramic_vase_01:{leaf:'ceramic_vase_01',rough:.07,gain:1.1,solid:true},ceramic_vase_02:{leaf:'ceramic_vase_02',rough:.16,gain:1.1,solid:true},
 brass_vase_01:{leaf:'brass_vase_01',rough:.22,gain:1.6,metal:1,solid:true}
}
const gold=(extra={})=>new THREE.MeshStandardMaterial({color:new THREE.Color(1,.68,.30),metalness:1,roughness:.2,envMapIntensity:1.5,...extra})

// Pictures are unpacked outside the script (ImageBitmap) and let go once the graphics card has them; when the card loses
// them they are fetched again (again()).
const bitmap=async(url,priority='auto')=>{
 const r=await fetch(url,{priority});if(!r.ok)throw new Error(url+' '+r.status)
 return createImageBitmap(await r.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})
}
const hold=(t,b)=>{t.image=b;t.onUpdate=()=>{t.onUpdate=null;b.close()};t.needsUpdate=true}
const kept=new Map()
export async function picture(url,priority){
 if(!self.createImageBitmap)return new THREE.TextureLoader().loadAsync(url)
 const t=new THREE.Texture();t.flipY=false;hold(t,await bitmap(url,priority));kept.set(t,url);return t
}
export const again=()=>Promise.all([...kept].map(async([t,url])=>{const b=await bitmap(url);t.dispose();hold(t,b)}))
// Every picture a scene shows.
export function picturesOf(scene){
 const seen=new Set();scene.traverse(o=>{for(const m of [o.material].flat())if(m)for(const v of Object.values(m))if(v?.isTexture&&v.image&&!v.isRenderTargetTexture)seen.add(v)});return seen
}

// card: a promise of the renderer.
export async function loadShowroom(card,small){
 let renderer
 // 44f4785bfd: a stamp of the room's files (build.mjs), so a browser never mixes old and new.
 const stamp='?v=44f4785bfd',base='home/room/'
 const get=async(url,how)=>{const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);return r[how]()}
 // The light pictures come first everywhere, so the room opens soon; on computers sharpen() brings the full ones after.
 const shot=async(name,srgb=true,full=false)=>{
  const t=await picture(base+name+(full?'.webp':'-s.webp')+stamp,full&&name!=='light'?'low':'auto')
  if(srgb)t.colorSpace=THREE.SRGBColorSpace
  t.wrapS=t.wrapT=srgb?THREE.MirroredRepeatWrapping:THREE.ClampToEdgeWrapping
  if(renderer)t.anisotropy=finest()
  return t
 }
 const finest=()=>Math.min(small?4:8,renderer.capabilities.getMaxAnisotropy())
 const names=[...new Set(Object.values(SURFACES).map(s=>s.stone).filter(Boolean))]
 const greens=Object.values(SURFACES).filter(s=>s.leaf&&!s.stone).map(s=>s.leaf).filter((n,i,all)=>all.indexOf(n)===i)
 const [leafs,[info,bin,light,...pictures]]=await Promise.all([Promise.all(greens.map(async n=>[n,...await Promise.all([shot(n),shot(n+'-nor',false)])])),Promise.all([get(base+'showroom.json'+stamp,'json'),load(base+'showroom.bin'+stamp),shot('light',false,!small),...names.map(n=>shot(n))])])
 const leaves=Object.fromEntries(leafs.map(([n,map,relief])=>[n,{map,relief}]))
 const stones=Object.fromEntries(names.map((n,i)=>[n,pictures[i]]))
 light.channel=1
 renderer=await card;for(const t of [light,...pictures,...leafs.flatMap(([,map,relief])=>[map,relief])])t.anisotropy=finest()

 // ---- Mirror for the floor: the room seen from below, drawn first and used by the floor.
 const mirror={target:new THREE.WebGLRenderTarget(16,16,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),matrix:new THREE.Matrix4(),camera:new THREE.PerspectiveCamera(),hidden:[],size:small?.4:.6}
 const eye=new THREE.Vector3(),at=new THREE.Vector3(),turn=new THREE.Matrix4()
 function drawMirror(scene,camera){
  const m=mirror.camera
  camera.getWorldPosition(eye);turn.extractRotation(camera.matrixWorld)
  at.set(0,0,-1).applyMatrix4(turn).add(eye)
  m.up.set(0,1,0).applyMatrix4(turn);m.up.y*=-1;m.up.negate()
  m.position.set(eye.x,-eye.y,eye.z);m.lookAt(at.x,-at.y,at.z)
  m.updateMatrixWorld();m.projectionMatrix.copy(camera.projectionMatrix);m.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
  mirror.matrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse)
  for(const o of mirror.hidden)o.visible=false
  renderer.setRenderTarget(mirror.target);renderer.clear();renderer.render(scene,m);renderer.setRenderTarget(null)
  for(const o of mirror.hidden)o.visible=true
 }

 // ---- Materials
 // Baked light is diffuse light; the environment map only adds reflections.
 const noAmbient=THREE.ShaderChunk.lights_fragment_maps
  .replace('iblIrradiance += getIBLIrradiance( geometryNormal );','')
  .replace('lightMapTexel.rgb * lightMapIntensity','lightMapTexel.rgb*lightMapTexel.rgb*lightMapIntensity')
 // The crest's shadow on the logo wall: entrance.js draws it as the crest turns.
 const shadow={map:{value:new THREE.DataTexture(new Uint8Array(4),1,1)},box:{value:new THREE.Vector4(0,0,1,1)},depth:{value:0}}
 shadow.map.value.needsUpdate=true
 // hole: the back wall is open behind the door upstairs.
 function lightMapped(s,floor,wall,hole){
  const m=new THREE.MeshStandardMaterial({roughness:s.rough,metalness:0,lightMap:light,lightMapIntensity:Math.PI*info.lightPeak,envMapIntensity:floor?0:.55})
  if(s.stone)m.map=stones[s.stone];else m.color.setRGB(...s.color)
  if(s.gain)m.color.multiplyScalar(s.gain)
  if(s.lit){m.emissive.setScalar(1);m.emissiveMap=m.map;m.emissiveIntensity=s.lit}
  m.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_maps>',noAmbient)
   if(wall){
    sh.uniforms.crestShadow=shadow.map;sh.uniforms.crestBox=shadow.box;sh.uniforms.crestDepth=shadow.depth
    sh.vertexShader='varying vec2 vWall;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n\tvWall=(modelMatrix*vec4(transformed,1.0)).xy;')
    sh.fragmentShader='uniform sampler2D crestShadow;uniform vec4 crestBox;uniform float crestDepth;varying vec2 vWall;\n'+sh.fragmentShader.replace(noAmbient,noAmbient+`
	vec2 onCrest=(vWall-crestBox.xy)/crestBox.zw;
	float dim=crestDepth*texture2D(crestShadow,clamp(onCrest,0.0,1.0)).r;
	irradiance*=1.0-dim*vec3(0.92,1.0,1.06);`)
   }
   if(hole){
    sh.vertexShader='varying vec3 vHole;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n\tvHole=(modelMatrix*vec4(transformed,1.0)).xyz;')
    sh.fragmentShader='varying vec3 vHole;\n'+sh.fragmentShader.replace('#include <map_fragment>','if(vHole.z>10.9&&abs(vHole.x-6.85)<0.6&&vHole.y>2.84&&vHole.y<4.198)discard;\n\t#include <map_fragment>')
   }
   if(!floor)return
   sh.uniforms.mirrorMap={value:mirror.target.texture};sh.uniforms.mirrorMatrix={value:mirror.matrix}
   sh.vertexShader='uniform mat4 mirrorMatrix;varying vec4 vMirror;varying vec3 vPlace;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n\tvPlace=(modelMatrix*vec4(transformed,1.0)).xyz;vMirror=mirrorMatrix*vec4(vPlace,1.0);')
   sh.fragmentShader='uniform sampler2D mirrorMap;varying vec4 vMirror;varying vec3 vPlace;\n'+sh.fragmentShader
    // 120 x 120 cm tiles, starting at the base of the logo wall (z = -5.2): each shows its own part of the stone, with a hairline joint.
    .replace('#include <map_fragment>',`
	vec2 m2=vec2(vPlace.x,vPlace.z+5.2)/1.2;vec2 cell=floor(m2);vec2 local=(m2-cell)*1.2;
	vec2 hop=fract(sin(vec2(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3))))*43758.5453);
	vec2 spot=(local+hop*2.8)/4.0;
	vec4 stone=textureGrad(map,spot,dFdx(vPlace.xz/4.0),dFdy(vPlace.xz/4.0));
	float edge=min(min(local.x,1.2-local.x),min(local.y,1.2-local.y));
	float aa=max(fwidth(vPlace.x),fwidth(vPlace.z))*0.75;
	float halfW=max(0.0012,aa);
	float joint=(1.0-smoothstep(halfW-aa,halfW+aa,edge))*min(1.0,0.0012/halfW);
	diffuseColor.rgb*=stone.rgb*(1.0-0.55*joint);`)
    .replace('#include <opaque_fragment>',`
	float facing=clamp(dot(normalize(cameraPosition-vPlace),vec3(0.0,1.0,0.0)),0.0,1.0);
	float shine=(0.045+0.955*pow(1.0-facing,5.0))*(1.0-0.8*joint);
	vec2 mv=vMirror.xy/vMirror.w;vec3 seen=vec3(0.0);
	for(int i=0;i<4;i++)seen+=textureLod(mirrorMap,mv+(vec2(float(i&1),float(i>>1))-0.5)*${(s.rough*.06).toFixed(4)},${(s.rough*12).toFixed(2)}).rgb*0.25;
	outgoingLight=outgoingLight*(1.0-shine)+seen*shine;
	#include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=>'hc-room'+(floor?'-floor'+s.rough:'')+(wall?'-wall':'')+(hole?'-hole':'')
  return m
 }
 function vertexLit(s,peak){
  const m=new THREE.MeshBasicMaterial({vertexColors:true,side:s.stone?THREE.FrontSide:THREE.DoubleSide})
  if(s.stone)m.map=stones[s.stone];else m.color.setRGB(...s.color)
  if(s.gain)m.color.multiplyScalar(s.gain)
  m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=vColor.rgb*vColor.rgb*'+peak.toFixed(4)+';')}
  m.customProgramCacheKey=()=>'hc-vertex'+peak.toFixed(4)
  return m
 }
 // A leaf: baked light times its colour, its veins from the relief picture, and the soft
 // shine of the room on its skin.
 function leafLit(s,peak){
  const {map,relief=null}=s.stone?{map:stones[s.stone]}:leaves[s.leaf]
  if(relief)map.wrapS=map.wrapT=relief.wrapS=relief.wrapT=THREE.RepeatWrapping
  // glTF pictures have their first row at the top; the packed UVs come from Blender (bottom).
  const m=new THREE.MeshStandardMaterial({map,normalMap:relief,roughness:s.rough,metalness:s.metal||0,vertexColors:true,side:THREE.DoubleSide,envMapIntensity:s.metal?1.6:1.1})
  m.color.setRGB(...s.tint||[1,1,1]).multiplyScalar(s.gain)
  m.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','vec3 leafLight=vColor.rgb*vColor.rgb*'+peak.toFixed(4)+';')
    .replace('#include <lights_fragment_maps>',noAmbient+`
	// The lamps stand in front of the wall, above: turn the veins towards them.
	vec3 lamp=normalize((viewMatrix*vec4(-0.75,0.65,0.1,0.0)).xyz);
	float veins=clamp(1.0+1.3*(abs(dot(normal,lamp))-abs(dot(nonPerturbedNormal,lamp))),0.35,1.9);
	reflectedLight.indirectDiffuse+=diffuseColor.rgb*leafLight*veins;
	${s.solid?'':'radiance*=min(1.0,0.12+1.4*max(leafLight.r,leafLight.g));'}`)
  }
  m.customProgramCacheKey=()=>'hc-leaf'+!!relief+!!s.solid+peak.toFixed(4)
  return m
 }
 // The big gold ribbons: brushed along their length, darker where metal and stone stand close.
 function goldBar(peak){
  const w=1024,h=256,c=document.createElement('canvas');c.width=w;c.height=h
  const pen=c.getContext('2d');let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
  pen.fillStyle='#808080';pen.fillRect(0,0,w,h)
  for(let i=0;i<5200;i++){
   const x=rnd()*w,y=Math.floor(rnd()*h),l=60+rnd()*380,v=rnd()<.5?0:255
   pen.fillStyle='rgba('+v+','+v+','+v+','+(.03+rnd()*.10)+')'
   pen.fillRect(x,y,l,1);pen.fillRect(x-w,y,l,1)
  }
  const grain=new THREE.CanvasTexture(c);grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.repeat.set(1.6,7);grain.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy())
  const m=gold({roughness:.42,roughnessMap:grain,bumpMap:grain,bumpScale:.25,vertexColors:true,envMapIntensity:1.5})
  m.onBeforeCompile=sh=>{
   sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','float openTo=clamp(vColor.r*vColor.r*'+peak.toFixed(4)+',0.0,1.0);')
    .replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>\n\tradiance*=mix(diffuseColor.rgb*0.22,vec3(1.0),smoothstep(0.05,0.85,openTo));')
  }
  m.customProgramCacheKey=()=>'hc-bar'+peak.toFixed(4)
  return m
 }
 const plain={
  led:()=>new THREE.MeshBasicMaterial({color:WARM.clone().multiplyScalar(9)}),
  glow:()=>new THREE.MeshBasicMaterial({color:WARM.clone().multiplyScalar(.9),side:THREE.DoubleSide}),
  gold:()=>gold({side:THREE.DoubleSide}),
  glass:()=>new THREE.MeshStandardMaterial({color:0xdfeee6,roughness:.03,transparent:true,opacity:.16,envMapIntensity:1.4,side:THREE.DoubleSide,depthWrite:false}),
  crystal:()=>new THREE.MeshStandardMaterial({color:0xfff0d8,roughness:.06,metalness:.25,emissive:WARM,emissiveIntensity:1.5,envMapIntensity:1.6}),
  soil:()=>new THREE.MeshBasicMaterial({color:0x050302})
 }

 // ---- Geometry
 const room=new THREE.Group(),used={}
 for(const p of info.parts){
  const g=new THREE.BufferGeometry(),n=p.verts
  const q=new Uint16Array(bin,p.position,n*4),pos=new Float32Array(n*3)
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)pos[i*3+k]=p.lo[k]+q[i*4+k]/65535*p.span[k]
  g.setAttribute('position',new THREE.BufferAttribute(pos,3))
  g.setAttribute('normal',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new (p.light==='shade'?Int16Array:Int8Array)(bin,p.normal,n*4),4),3,0,true))
  const uv=(at,[a,b,w,h])=>{const s=new Uint16Array(bin,at,n*2),d=new Float32Array(n*2);for(let i=0;i<n;i++){d[i*2]=a+s[i*2]/65535*w;d[i*2+1]=b+s[i*2+1]/65535*h}return new THREE.BufferAttribute(d,2)}
  if(p.uv)g.setAttribute('uv',uv(p.uvAt,p.uv))
  if(p.uv1)g.setAttribute('uv1',uv(p.uv1At,p.uv1))
  if(p.colorAt!==undefined)g.setAttribute('color',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Uint8Array(bin,p.colorAt,n*4),4),3,0,true))
  g.setIndex(new THREE.BufferAttribute(p.wide?new Uint32Array(bin,p.index,p.tris*3):new Uint16Array(bin,p.index,p.tris*3),1))
  const floor=p.name==='Floor'||p.name==='FloorDisc',wall=p.name==='LogoWall',hole=p.name==='Shell',key=p.mat+p.light+floor+wall+hole+(p.max||'')
  const m=used[key]??=p.light==='shade'?goldBar(p.max):p.light==='map'?lightMapped(SURFACES[p.mat],floor,wall,hole):SURFACES[p.mat]?.leaf?leafLit(SURFACES[p.mat],p.max):p.light==='vertex'?vertexLit(SURFACES[p.mat],p.max):plain[p.mat]()
  const mesh=new THREE.Mesh(g,m);mesh.name=p.name;mesh.matrixAutoUpdate=false
  if(floor||small&&SURFACES[p.mat]?.leaf&&!SURFACES[p.mat].solid)mirror.hidden.push(mesh)      // phones: no leaves in the mirror
  room.add(mesh)
 }
 // ---- The door at the end of the gallery (Door* in build_showroom.py): two leaves on their hinges,
 // and behind them a calm warm light that falls out over the floor as they open. gate(0..1).
 const gate=(()=>{
  // The thin golden lines and the pulls keep a little light of their own, so they read from the stairs.
  const inlay=gold({roughness:.26,envMapIntensity:1.9,emissive:new THREE.Color(.20,.115,.035)})
  const leaf=(side,x,way)=>{
   const g=new THREE.Group();g.position.set(x,0,10.99);room.add(g)
   for(const name of ['DoorLeaf'+side,'DoorPull'+side]){const m=room.getObjectByName(name);m.position.set(-x,0,-10.99);m.updateMatrix();g.add(m);if(name.startsWith('DoorPull'))m.material=inlay}
   return open=>{g.rotation.y=way*1.72*open}
  }
  const swing=[leaf('A',6.253,-1),leaf('B',7.447,1)],white=new THREE.Color(1,.90,.74)
  const beyond=new THREE.Mesh(new THREE.BoxGeometry(2.6,2.01,3).translate(6.85,3.355,12.52),new THREE.MeshBasicMaterial({side:THREE.BackSide,color:white}))
  // Soft light: brightest at the door, gone at its edges.
  const glow=(w,h,paint)=>{
   const c=document.createElement('canvas');c.width=c.height=128;const pen=c.getContext('2d'),im=pen.createImageData(128,128)
   for(let y=0;y<128;y++)for(let x=0;x<128;x++){const v=Math.max(0,Math.min(1,paint((x+.5)/64-1,(y+.5)/128)))*255,i=(y*128+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}
   pen.putImageData(im,0,0)
   return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),color:white.clone(),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:true}))
  }
  const halo=glow(4.4,3,(x,y)=>Math.pow(Math.max(0,1-Math.hypot(x,(y-.5)*2)),2)),carpet=glow(3,5.2,(x,y)=>{const wide=.40+.55*y,k=Math.max(0,1-y);return Math.pow(k,1.6)*(1-THREE.MathUtils.smoothstep(Math.abs(x),wide*.55,wide))})
  halo.rotation.y=Math.PI;halo.position.set(6.85,3.5,10.86)
  carpet.rotation.set(-Math.PI/2,0,Math.PI);carpet.position.set(6.85,2.845,8.38)
  const parts=[beyond,halo,carpet];for(const m of parts){m.visible=false;m.raycast=()=>{};room.add(m)}
  return open=>{
   for(const f of swing)f(open)
   for(const m of parts)m.visible=open>0
   beyond.material.color.copy(white).multiplyScalar(.34+.26*open)
   halo.material.color.copy(white).multiplyScalar(.22*open*open);carpet.material.color.copy(white).multiplyScalar(.28*open)
  }
 })()
 // The full pictures, one after the other, the largest surfaces first. still(): waits for a quiet moment; then(): one is in.
 async function sharpen(still,then){
  const list=[...names.map(n=>[stones[n],n,true]),...leafs.flatMap(([n,map,relief])=>[[map,n,true],[relief,n+'-nor',false]])]
  await still();let next=shot(list[0][1],true,true)
  for(const [i,[old,name,srgb]] of list.entries()){
   const t=await next;next=list[i+1]&&shot(list[i+1][1],list[i+1][2],true);next?.catch(()=>{});t.wrapS=old.wrapS;t.wrapT=old.wrapT
   await still();renderer.initTexture(t)
   room.traverse(o=>{for(const m of [o.material].flat())if(m)for(const k in m)if(m[k]===old)m[k]=t})
   kept.delete(old);old.dispose();then()
  }
 }
 return {room,gate,sharpen,crest:info.crest,gold,shadow,drawMirror,resize(w,h){mirror.target.setSize(Math.max(16,Math.round(w*mirror.size)),Math.max(16,Math.round(h*mirror.size)))}}
}
