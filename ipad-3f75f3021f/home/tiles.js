// "شوف المقاسات" on Home: a tile of each type floats over the showroom, which
// stays behind them, blurred. Choosing one brings it forward with its sizes, and the tile takes
// the shape of the size chosen. Loaded by onepage.js on the first click. Without WebGL the tiles
// are flat pictures with the same names and sizes.

import {light,ratio} from './../quality.js?v=b572e8c8b1'
import {stone,photo,thumb,picture as fetched,soon,only,ahead,generous} from './../stone.js?v=b572e8c8b1'
const KINDS=[{"id":"porcelain","name":"بورسلين","en":"Porcelain","surfaces":["wall","floor"],"products":[{"code":"PORTO-ROUSHAN","name":"بورتو روشن","en":"Porto Roushan","sizes":[[120,60]],"rgb":[220,220,218],"seed":1,"image":"porto-roushan-1.webp","small":true,"imageWidth":60,"finish":"polished"},{"code":"ANALIA-BLACK","name":"أناليا أسود","en":"Analia Black","sizes":[[120,60]],"rgb":[31,25,23],"seed":3,"image":"analia-black-1.webp","small":true,"imageWidth":59,"finish":"polished"},{"code":"IKON-CREAM","name":"آيكون كريمي","en":"Ikon Cream","sizes":[[120,60]],"rgb":[247,236,224],"seed":8,"image":"ikon-cream-1.webp","small":true,"imageWidth":60,"finish":"matte"},{"code":"ROZAS-GRAY-DARK","name":"روزاس رصاصي غامق","en":"Rozas Gray Dark","sizes":[[120,60]],"rgb":[76,75,79],"seed":10,"image":"rozas-gray-dark-1.webp","small":true,"imageWidth":53,"finish":"matte"},{"code":"MARINO-GRAY","name":"مارينو رصاصي","en":"Marino Gray","sizes":[[120,60]],"rgb":[169,173,176],"seed":11,"image":"marino-gray-1.webp","small":true,"imageWidth":54,"finish":"carving"},{"code":"LASKO-DARK-GRAY","name":"لاسكو رصاصي غامق","en":"Lasko Dark Gray","sizes":[[120,60]],"rgb":[121,121,121],"seed":17,"image":"lasko-dark-gray-1.webp","small":true,"imageWidth":60,"finish":"sugar"},{"code":"LASKO-LIGHT-GRAY","name":"لاسكو رصاصي فاتح","en":"Lasko Light Gray","sizes":[[120,60]],"rgb":[200,200,200],"seed":18,"image":"lasko-light-gray-1.webp","small":true,"imageWidth":60,"finish":"sugar"},{"code":"PAN-BEIGE","name":"بان بيج","en":"Pan Beige","sizes":[[120,60]],"rgb":[211,193,170],"seed":19,"image":"pan-beige-1.webp","small":true,"imageWidth":53,"finish":"matte"},{"code":"REAL-MARRONE","name":"ريال ماروني","en":"Real Marrone","sizes":[[120,60]],"rgb":[183,174,163],"seed":20,"image":"real-marrone-1.webp","small":true,"imageWidth":60,"finish":"matte"},{"code":"ARISTON-LIGHT","name":"أريستون لايت","en":"Ariston Light","sizes":[[120,60]],"rgb":[226,226,226],"seed":2,"image":"ariston-light-1.webp","small":true,"imageWidth":60,"finish":"polished"},{"code":"CAMEROON","name":"كاميرون","en":"Cameroon","sizes":[[120,60]],"rgb":[179,177,175],"seed":12,"image":"cameroon-1.webp","small":true,"imageWidth":52},{"code":"TRAVERTINE-CREAM-P","name":"ترافرتين كريمي ملمّع","en":"Travertine Cream Polished","sizes":[[120,60]],"rgb":[245,236,222],"seed":13,"image":"travertine-cream-polished-1.webp","small":true,"imageWidth":60,"finish":"polished"},{"code":"TRAVERTINE-CREAM-M","name":"ترافرتين كريمي مطفي","en":"Travertine Cream Matte","sizes":[[120,60]],"rgb":[241,231,218],"seed":14,"image":"travertine-cream-matte-1.webp","small":true,"imageWidth":60,"finish":"matte"},{"code":"TRAVERTINE-CREAM-C","name":"ترافرتين كريمي محفور","en":"Travertine Cream Carving","sizes":[[120,60]],"rgb":[236,226,213],"seed":15,"image":"travertine-cream-carving-1.webp","small":true,"imageWidth":60,"finish":"carving"},{"code":"TRAVERTINE-GREY-C","name":"ترافرتين رصاصي محفور","en":"Travertine Grey Carving","sizes":[[120,60]],"rgb":[196,196,196],"seed":16,"image":"travertine-grey-carving-1.webp","small":true,"imageWidth":60,"finish":"carving"},{"code":"RAMIRA","name":"راميرا","en":"Ramira","sizes":[[120,60]],"rgb":[156,154,160],"seed":4,"image":"ramira-1.webp","small":true,"imageWidth":60,"finish":"polished"},{"code":"TRAVERTINE-NOVA-GRAY","name":"ترافرتين نوفا","en":"Travertine Nova Gray","sizes":[[120,60]],"rgb":[233,220,205],"seed":5,"image":"travertine-nova-gray-1.webp","small":true,"imageWidth":60,"finish":"polished"},{"code":"TRAVERTINE-MARVEL-GRAY","name":"ترافرتين مارفل رصاصي","en":"Travertine Marvel Gray","sizes":[[120,60]],"rgb":[211,211,210],"seed":6,"image":"travertine-marvel-gray-1.webp","small":true,"imageWidth":60,"finish":"matte"},{"code":"GRIT-BEIGE","name":"غريت بيج","en":"Grit Beige","sizes":[[120,60]],"rgb":[253,244,235],"seed":7,"image":"grit-beige-1.webp","small":true,"imageWidth":59,"finish":"matte"},{"code":"CERMENT","name":"سيرمنت","en":"Cerment","sizes":[[120,60]],"rgb":[244,238,230],"seed":9,"image":"cerment-1.webp","small":true,"imageWidth":59,"finish":"polished"},{"code":"SIBEL","name":"سيبل","en":"Sibel","sizes":[[80,80]],"rgb":[235,235,235],"seed":21,"image":"sibel-1.webp","small":true,"imageWidth":80,"finish":"polished"},{"code":"MARTA","name":"مارتا","en":"Marta","sizes":[[80,80]],"rgb":[191,186,182],"seed":22,"image":"marta-1.webp","small":true,"imageWidth":80,"finish":"polished"},{"code":"ARVA","name":"أرفا","en":"Arva","sizes":[[80,80]],"rgb":[240,226,205],"seed":25,"image":"arva-1.webp","small":true,"imageWidth":80,"finish":"polished"},{"code":"KAMELIYA","name":"كاميليا","en":"Kameliya","sizes":[[80,80]],"rgb":[200,203,205],"seed":26,"image":"kameliya-1.webp","small":true,"imageWidth":80,"finish":"polished"},{"code":"BENITA","name":"بينيتا","en":"Benita","sizes":[[80,80]],"rgb":[214,208,204],"seed":23,"image":"benita-1.webp","small":true,"imageWidth":78,"finish":"polished"},{"code":"ELVIN","name":"إلفين","en":"Elvin","sizes":[[80,80]],"rgb":[252,246,234],"seed":24,"image":"elvin-1.webp","small":true,"imageWidth":80,"finish":"polished"},{"code":"MARSH-BONE","name":"مارش عظمي","en":"Marsh Bone","sizes":[[120,120]],"rgb":[235,230,225],"seed":27,"image":"marsh-bone-1.webp","small":true,"imageWidth":120,"finish":"polished"},{"code":"ELEGANT","name":"إليغانت","en":"Elegant","sizes":[[120,120]],"rgb":[241,240,239],"seed":28,"image":"elegant-1.webp","small":true,"imageWidth":118,"finish":"polished"}],"sizes":[[80,80],[120,120],[120,60]]}]      // [{id,name,en,surfaces,sizes,products}] from data/products.json (build.mjs)
const FINISH={"polished":["ملمّع","Polished"],"matte":["مطفي","Matte"],"carving":["محفور","Carving"],"sugar":["سكري","Sugar"]}
const name=s=>s.join('x'),madeIn=(p,size)=>!p.sizes||p.sizes.some(s=>name(s)===name(size)),at=file=>new URL('../stones/'+file,import.meta.url).href
// How each finish shines: roughness and the clear coat over it.
const SHINE={polished:[.16,.5],matte:[.62,.001],carving:[.6,.001],sugar:[.55,.05]}
// What each type opens with, while it is in the data; otherwise its first tile.
const FIRST={porcelain:'PORTO-ROUSHAN'}
KINDS.forEach(k=>{
 k.piece=k.products.find(p=>p.code===FIRST[k.id])||k.products[0]
 k.first=k.piece.sizes?.[0]||k.sizes[Math.floor(k.sizes.length/2)]
})
async function ownStone({rgb,seed,image,imageWidth},size){
 if(image)try{const img=new Image();img.src=at(image);await img.decode();return photo(img,imageWidth,size)}catch{console.warn('picture missing',image)}
 return stone(rgb,seed,size)
}
const count=n=>[n===1?'مقاس واحد':n===2?'مقاسان':n<11?n+' مقاسات':n+' مقاسًا',n===1?'1 size':n+' sizes']
// The name of a tile and its finish.
const about=p=>{const f=FINISH[p.finish];return [p.name+(f?' · '+f[0]:''),p.en+(f?' · '+f[1]:'')]}
// With one type there is nothing to choose between: its tile opens at once with its sizes.
const ONE=KINDS.length===1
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
  +'<hc-sizes class="tileSizes"><hc-kinds role="group"'+(ONE?' hidden':'')+hcLang.label('الخامة','Material')+'>'+KINDS.map((k,i)=>'<button type="button" data-kind="'+i+'"'+hcLang.text(k.name,k.en)+'</button>').join('')+'</hc-kinds><p class="tileNow" aria-live="polite"></p><p class="tileOn"></p><menu></menu><div class="tileStones" role="group"'+hcLang.label('الأنواع','Tiles')+'></div><a href="/3d"'+hcLang.text('جرّبه داخل الصالة','Try it in the room')+'</a></hc-sizes>'
  +'<button type="button" class="tileClose"><b aria-hidden="true">×</b> <span'+hcLang.text('رجوع للمعرض','Back to the showroom')+'</span></button>'
 const canvas=box.querySelector('canvas'),names=[...box.querySelectorAll('.tileName')],side=box.querySelector('.tileSizes'),list=box.querySelector('menu'),stones=box.querySelector('.tileStones')
 // One row (style.css): the wheel of a mouse moves it sideways.
 stones.addEventListener('wheel',e=>{if(stones.scrollWidth>stones.clientWidth&&!e.deltaX){e.preventDefault();stones.scrollLeft+=e.deltaY*(document.documentElement.dir==='rtl'?-1:1)}},{passive:false})
 // The tiles of a type that are made in a size, as small pictures.
 const lay=(k,size,piece)=>{
  const fit=k.products.filter(p=>madeIn(p,size)),now=k.id+name(size)
  if(stones.dataset.of!==now){
   stones.dataset.of=now;stones.scrollTo(0,0)
   stones.replaceChildren(...fit.map(p=>{
    const b=document.createElement('button');b.type='button';b.dataset.piece=p.code;hcLang.name(b,p.name,p.en);b.title=hcLang.t(p.name,p.en)
    b.style.backgroundColor='rgb('+p.rgb+')'
    const show=url=>{b.style.backgroundImage='url('+url+')'}
    if(p.small)show(at('small/'+p.image));else if(p.image)thumb(at(p.image)).then(show,()=>{});else show(stone(p.rgb,p.seed,96).toDataURL())
    return b
   }))
  }
  for(const b of stones.children)b.setAttribute('aria-pressed',String(b.dataset.piece===piece.code))
 }
 const fitting=(k,size,piece)=>madeIn(piece,size)?piece:k.products.find(p=>madeIn(p,size))
 const land=()=>side.querySelector(ONE?'menu button[aria-pressed=true]':'hc-kinds button[aria-pressed=true]').focus({preventScroll:true})
 // The same dialog with plain pictures: no floating, everything else works.
 function flat(){
  let chosen=-1,open=false,now='',piece=null
  box.classList.add('flat');canvas.remove()
  const picture=async p=>p.image?at(p.image):(await ownStone(p,512)).toDataURL('image/jpeg',.85)
  KINDS.forEach((k,i)=>{const d=document.createElement('i');names[i].prepend(d);picture(k.piece).then(u=>{d.style.backgroundImage="url('"+u+"')"})})
  const big=document.createElement('i');big.className='flatBig';box.prepend(big)
  const size=s=>{
   now=s.join('x')
   list.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.size===s.join('x'))))
   box.querySelector('.tileNow').innerHTML=text(s)+' <small'+hcLang.text('سم','cm')+'</small>';big.style.aspectRatio=s[1]+'/'+s[0];take(fitting(KINDS[chosen],s,piece),s)
  }
  const take=(p,s=now.split('x').map(Number))=>{piece=p;lay(KINDS[chosen],s,p);hcLang.put(box.querySelector('.tileOn'),...about(p));picture(p).then(u=>{if(piece===p)big.style.backgroundImage="url('"+u+"')"})}
  const choose=i=>{
   chosen=i;box.classList.toggle('chosen',i>=0);side.inert=i<0;names.forEach(n=>n.inert=i>=0)
   if(i<0)return
   const k=KINDS[i];piece=k.piece
   side.querySelectorAll('hc-kinds button').forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)))
   list.innerHTML=k.sizes.map(s=>'<button type="button" data-size="'+s.join('x')+'">'+text(s)+'</button>').join('')
   size(k.first)
  }
  box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.className==='tileClose')onclose();else if(b.dataset.kind)choose(+b.dataset.kind);else if(b.dataset.piece)take(KINDS[chosen].products.find(p=>p.code===b.dataset.piece));else if(b.dataset.size)size(b.dataset.size.split('x').map(Number))})
  return {box,get open(){return open},get chosen(){return chosen},get tile(){return chosen<0?null:{type:KINDS[chosen].id,size:now,code:piece.code}},show(n=-1){open=true;if(ONE)n=0;choose(n);document.body.append(box);if(n<0)names[0].focus({preventScroll:true});else land()},back(){if(chosen<0||ONE)return false;choose(-1);return true},hide(){open=false;box.remove()}}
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
 // The picture of a tile covers it whole; a drawn stone or a colour of no fixed size is a part of a larger one.
 const maps=new Map()
 const mapOf=(p,little=false)=>{
  const key=p.code+(little?'/small':'')
  if(!maps.has(key))maps.set(key,(async()=>{
   const whole=!!(p.image&&p.sizes)
   let of;if(whole){const i=await fetched(at((little?'small/':'')+p.image));of=document.createElement('canvas');of.width=i.width;of.height=i.height;of.getContext('2d').drawImage(i,0,0);i.close?.()}else of=await ownStone(p,small?512:1024)
   const map=new THREE.CanvasTexture(of)
   map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.MirroredRepeatWrapping
   if(whole)map.offset.set(.5,.5);else{map.repeat.setScalar(.42);map.offset.set(.37,.41)}
   map.userData={whole,code:p.code,small:little};map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return map
  })().catch(err=>{maps.delete(key);throw err}))
  const own=maps.get(key);maps.delete(key);maps.set(key,own);return own
 }
 // On a slow line the small picture comes first.
 const bring=(p,put)=>soon(mapOf(p),p.small&&p.sizes&&(()=>mapOf(p,true)),put)
 let ready=false
 const items=await Promise.all(KINDS.map(async(k,i)=>{
  const face=new THREE.MeshPhysicalMaterial({clearcoatRoughness:.04,envMapIntensity:.9})
  const mesh=new THREE.Mesh(new THREE.BufferGeometry(),[face,face]),size=k.first
  mesh.userData.i=i;scene.add(mesh)
  const t={k,mesh,piece:k.piece,size,l:size[0],w:size[1],shape:'',x:0,y:0,scale:.001,yaw:i?1.6:-1.6,drag:0,phase:i*2.1};shine(t);await bring(k.piece,map=>{if(t.piece!==k.piece)return;face.map=map;t.shape='';face.needsUpdate=true;if(ready)wake()});return t
 }))
 window.__hcShown=()=>items[chosen]?.mesh.material[0].map?.userData
 function shine(t){const m=t.mesh.material[0],[rough,coat]=SHINE[t.piece.finish]||[.16,.5];m.roughness=rough;m.clearcoat=coat}
 // The other tiles of this size, their small pictures first, come while the visitor looks at this one.
 const others=t=>{const near=t.k.products.filter(p=>p.image&&p.sizes&&madeIn(p,t.size)),n=near.indexOf(t.piece),list=[...near.slice(n+1),...near.slice(0,Math.max(0,n))];if(open)ahead([...list.filter(p=>p.small).map(p=>at('small/'+p.image)),...generous()?list.map(p=>at(p.image)):[]])}
 function take(p){
  const t=items[chosen];t.piece=p;lay(t.k,t.size,p);hcLang.put(box.querySelector('.tileOn'),...about(p))
  only(p.image?[at(p.image)]:[])
  bring(p,map=>{
   if(t.piece!==p)return
   t.mesh.material[0].map=map;t.shape='';shine(t);wake();if(!map.userData.small)others(t)
   for(const [code,own] of maps){if(maps.size<=(small?6:10))break;own.then(m=>{if(!items.some(i=>i.mesh.material[0].map===m)){maps.delete(code);m.dispose()}},()=>{})}
  }).catch(()=>{})
 }
 // Chrome before 128 measures an enlarged element (zoom) in its own, smaller pixels.
 const ruler=document.createElement('div');ruler.style.cssText='position:absolute;width:10px;zoom:2';document.body.append(ruler)
 const grown=ruler.getBoundingClientRect().width>15;ruler.remove()
 let chosen=-1,open=false,going=false,frame=0,last=0,time=0,W=0,ui=1,H=0,px=0,py=0,mx=0,my=0,grab=null
 ready=true

 // The tile as a slab with softened edges, in metres (portrait: length upright).
 function form(t,k){
  const id=t.l.toFixed(1)+'/'+t.w.toFixed(1)+'/'+k.toFixed(3);if(id===t.shape)return;t.shape=id
  const w=t.w/200,h=t.l/200,map=t.mesh.material[0].map,r=.006/k,s=new THREE.Shape([[-w,-h],[w,-h],[w,h],[-w,h]].map(p=>new THREE.Vector2(...p)))
  if(map.userData.whole){const a=map.image.width/map.image.height,k=Math.max(w,h*a);map.repeat.set(.5/k,.5*a/k)}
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
  box.querySelector('.tileNow').innerHTML=text(s)+' <small'+hcLang.text('سم','cm')+'</small>';take(fitting(t.k,s,t.piece));wake()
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
 canvas.addEventListener('pointerup',()=>{if(grab&&grab.moved<8&&chosen<0){choose(grab.i);land()}})
 canvas.addEventListener('lostpointercapture',()=>{grab=null;wake()})
 box.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.className==='tileClose')onclose()
  else if(b.dataset.kind){choose(+b.dataset.kind);land()}
  else if(b.dataset.piece)take(items[chosen].k.products.find(p=>p.code===b.dataset.piece))
  else if(b.dataset.size)size(b.dataset.size.split('x').map(Number))
 })
 document.addEventListener('visibilitychange',wake)
 new ResizeObserver(resize).observe(box)
 // Everything goes to the graphics card now, so the first picture comes at once.
 items.forEach((t,i)=>{form(t,1);t.mesh.position.x=i?-.6:.6;renderer.initTexture(t.mesh.material[0].map)})
 renderer.compile(scene,camera)
 const api={
  box,items,get chosen(){return chosen},get tile(){return chosen<0?null:{type:items[chosen].k.id,size:items[chosen].size.join('x'),code:items[chosen].piece.code}},get open(){return open},
  // again: the tile that was chosen before, with its size (back from the 3D room).
  show(again=-1){
   open=true;going=false;box.inert=false;choose(-1)
   items.forEach((t,i)=>{if(i!==again)t.size=t.k.first;[t.l,t.w]=t.size;t.scale=.001;t.yaw=i?1.6:-1.6;t.x=t.y=0})
   if(ONE)again=0
   box.classList.remove('leaving');document.body.append(box);if(again>=0)choose(again);W=0;resize();draw(0);wake()
   if(again<0)names[0].focus({preventScroll:true});else land()
  },
  // Escape first goes back to all the tiles.
  back(){if(chosen<0||ONE)return false;choose(-1);names[0].focus({preventScroll:true});return true},
  // Leaving is unhurried: the tiles draw back and fade while the showroom comes into focus.
  hide(){if(!open)return;open=false;only([]);going=!calm;grab=null;box.inert=true;box.classList.add('leaving');wake();setTimeout(()=>{if(!open){going=false;box.remove()}},calm?0:1300)}
 }
 return api
}
