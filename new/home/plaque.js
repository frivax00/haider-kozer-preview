// The words on the plaque of "About us" (Plaque in home/source/build_showroom.py): raised golden letters in
// the visitor's language. The page draws them, so that they are sharp and can change with the language.
import * as THREE from './../3d/vendor/three/build/three.module.js'

// Metres, on the wall beside the stairs: middle of the plaque, its size, and just in front of the stone.
const AT={x:8.366,y:2.95,z:2.45,w:2.5,h:1.15}
const WORDS={
 ar:['منذ 2008','نختار الحجر، وأنت تختار المكان'],
 en:['Since 2008','We choose the stone. You choose the place.']
}
export default function plaque(room,gold,small,sharp,wake){
 const W=small?1024:2048,H=Math.round(W*AT.h/AT.w),k=W/2048
 const page=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c}
 const face=page(),soft=page(),dim=page(),shape=new THREE.CanvasTexture(face),relief=new THREE.CanvasTexture(soft),shade=new THREE.CanvasTexture(dim)
 for(const t of [shape,relief,shade])t.anisotropy=sharp
 const m=gold({roughness:.3,transparent:true,alphaMap:shape,bumpMap:relief,bumpScale:3,envMapIntensity:1.9,emissive:new THREE.Color(.66,.35,.07),depthWrite:false})
 // Behind the letters their own soft shadow, which quiets the golden veins of the stone there. Same place, added
 // first: neither writes depth, so it is drawn first.
 for(const [name,look] of [['PlaqueShade',new THREE.MeshBasicMaterial({color:0x010503,transparent:true,alphaMap:shade,opacity:.86,depthWrite:false})],['PlaqueWords',m]]){
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(AT.w,AT.h),look)
  mesh.name=name;mesh.position.set(AT.x,AT.y,AT.z);mesh.rotation.y=-Math.PI/2;room.add(mesh)
 }
 function write(){
  const p=face.getContext('2d'),ar=hcLang.now!=='en',[since,line]=WORDS[ar?'ar':'en'],serif='Georgia,"Times New Roman",serif',words=ar?'"Segoe UI",Tahoma,"Noto Naskh Arabic",sans-serif':serif
  p.fillStyle='#000';p.fillRect(0,0,W,H);p.fillStyle='#fff';p.textAlign='center';p.textBaseline='alphabetic';p.direction='ltr'
  const put=(text,font,size,y,most)=>{p.font=font.replace('#',size*k);const wide=p.measureText(text).width;if(wide>most*k)p.font=font.replace('#',size*k*most*k/wide);p.fillText(text,W/2,y*k)}
  put('Haider Kozer','700 #px '+serif,262,338,1760)
  // A thin line on both sides of the year.
  p.direction=ar?'rtl':'ltr'
  p.font='700 '+158*k+'px '+words;const year=p.measureText(since).width/2+60*k
  p.fillText(since,W/2,576*k)
  for(const s of [-1,1])p.fillRect(W/2+(s<0?-year-300*k:year),(ar?526:522)*k,300*k,10*k)
  put(line,'700 #px '+words,ar?138:120,808,1780)
  const q=soft.getContext('2d');q.filter='blur('+3.2*k+'px)';q.drawImage(face,0,0);q.filter='none'
  const d=dim.getContext('2d');d.globalCompositeOperation='source-over';d.fillStyle='#000';d.fillRect(0,0,W,H);d.globalCompositeOperation='lighter'
  // Made soft by drawing it small and large again: older iPads have no filter on a canvas.
  for(const size of [40,96]){
   const c=document.createElement('canvas');c.width=size;c.height=Math.round(size*H/W)
   const x=c.getContext('2d');x.imageSmoothingQuality=d.imageSmoothingQuality='high';x.drawImage(face,0,0,c.width,c.height)
   for(let i=0;i<2;i++)d.drawImage(c,0,0,W,H)
  }
  shape.needsUpdate=relief.needsUpdate=shade.needsUpdate=true;wake?.()
 }
 write();hcLang.on(write)
}
