// The site as one page: on Home the menu walks the camera to a place in the showroom, and a
// section opens in a panel over it, without leaving the page. Each section is still an ordinary
// page of its own at its address; the panel shows that page in a frame (nav.js hides the menu
// inside it). Started by start.js; places: the order of the stops in entrance.js.
import {light} from './../quality.js?v=b572e8c8b1'
export default function onepage(hero,places){
 const root=document.documentElement,titles={'/download':['التحميلات','Downloads']},{t}=hcLang
 for(const [name,href] of places)titles[href]=name
 const clean=h=>h==='/'?h:h.replace(/\/$/,''),known=Object.fromEntries(Object.keys(titles).map(h=>[clean(h),h]))
 const stands=h=>h==='/about/'||h==='/contact/'
 const hash=h=>'#'+clean(h).slice(1),fromHash=()=>Object.values(known).find(h=>hash(h)===location.hash)
 root.classList.add('onepage')
 let panel=null,open=null,back=null,stop=0
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 const title=()=>{document.title=open?'Haider Kozer | '+t(...titles[open]):t(document.querySelector('title').dataset.ar,document.querySelector('title').dataset.en)}
 hcLang.on(title)
 function mark(){
  const now=clean(open||(wanted?'/product/':stop?places[stop-1][1]:'/'))
  document.querySelectorAll('#hcLinks a').forEach(a=>{if(clean(a.getAttribute('href'))===now)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})
 }
 function show(href){
  if(open===href)return
  if(!open)back=document.activeElement
  if(panel)put(panel)
  open=href
  const room=href==='/3d',mine=panel=room&&spare||build(href)
  if(mine===spare){spare=null;mine.inert=false;mine.className='onePanel under'}
  root.classList.add('covered')
  if(room){window.__hcEntrance?.goIn();root.classList.add('entering');arrive(mine)}else root.classList.remove('entering')
  title()
  mine.querySelector('button').focus({preventScroll:true})
  mark()
 }
 // One section in its panel. The 3D room can be built ahead of time, unseen (spare), and is kept
 // for the next visit on computers: moving a frame in the page would load it again.
 let spare=null
 const small=light
 function put(old){
  if(old.dataset.room!==undefined&&!small&&!spare&&old.querySelector('iframe')?.contentWindow?.__hc3d?.firstFrameMs){old.className='spareRoom';old.inert=true;spare=old}
  else old.remove()
 }
 function build(href,hidden){
  const room=href==='/3d',panel=document.createElement('section')
  if(room)panel.dataset.room=''
  // The 3D room runs under the glass menu, like the showroom.
  panel.className=hidden?'spareRoom':'onePanel'+(room?' under':'')
  if(hidden)panel.inert=true
  panel.setAttribute('role','dialog');hcLang.name(panel,...titles[href])
  panel.innerHTML='<p role="status"'+(room?hcLang.text('جارٍ فتح الصالة…','Opening the room…'):hcLang.text('جارٍ الفتح…','Opening…'))+'</p><button type="button"><b aria-hidden="true">×</b> <span'+hcLang.text('رجوع للمعرض','Back to the showroom')+'</span></button>'
  const frame=document.createElement('iframe')
  frame.title=t(...titles[href]);frame.allow='fullscreen'
  frame.src=new URL(HC_PAGES[href]||HC_PAGES[href+'/'],document.baseURI).href
  frame.addEventListener('load',()=>{
   panel.classList.add(room?'loaded':'ready')
   try{
    const inside=frame.contentWindow
    inside.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!inside.document.fullscreenElement)exit()})
    // A link to Home inside the panel closes it.
    inside.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(a&&a.getAttribute('href')==='/'){e.preventDefault();e.stopImmediatePropagation();leave()}},true)
   }catch{}
  })
  // Loading the room holds the page up for a moment: the camera sets off first.
  // It is started when the camera has all but stopped before the door; its files are fetched on the way.
  if(room&&!hidden&&!calm&&window.__hcEntrance){
   const since=performance.now(),start=()=>{
    if(!panel.isConnected)return
    const t=performance.now()-since
    if(window.__hcEntrance.moving&&t<9000)setTimeout(start,50);else panel.prepend(frame)
   }
   fetchRoom(true);setTimeout(start,450)
  }
  else panel.prepend(frame)
  panel.querySelector('button').onclick=()=>exit()
  document.body.append(panel)
  return panel
 }
 // The 3D room: the showroom stays in view until the room is drawn.
 function arrive(mine){
  const start=performance.now(),walk=window.__hcEntrance
  // The first frames of the room are the heavy ones: go on once two have come quickly (or after 1.5 s).
  const settled=go=>{
   let calmFrames=0,last=performance.now();const first=last
   const settle=now=>{
    calmFrames=now-last<60?calmFrames+1:0;last=now
    if(calmFrames>1||now-first>1500)go();else requestAnimationFrame(settle)
   }
   requestAnimationFrame(settle)
  }
  const look=()=>{
   if(panel!==mine)return
   const inside=mine.querySelector('iframe')?.contentWindow?.__hc3d
   if(!inside?.firstFrameMs&&!inside?.failed&&performance.now()-start<30000){setTimeout(look,80);return}
   if(inside?.firstFrameMs&&tried?.tile){inside.choose(tried.tile);tried.tile=null}
   // The camera is on its way up the stairs already and slows down before the door; now it speeds up: the door opens, white light fills the picture, and the room comes
   // out of the light.
   if(!calm&&inside?.firstFrameMs&&walk?.through(()=>{
    if(panel!==mine)return
    mine.classList.add('lit','ready');inside.arrive()
    settled(()=>walk.unveil())
   })){mine.classList.add('door');return}
   // From elsewhere (or with reduced motion) the room fades in over the showroom.
   if(!calm&&inside?.firstFrameMs)inside.arrive()
   walk?.glide()
   settled(()=>mine.classList.add('ready'))
  }
  look()
 }
 // Its files are fetched as soon as the camera stands at its place, so entering is quick. On computers this
 // happens anywhere, once the showroom has been quiet for a moment (early).
 let warm=false
 function fetchRoom(now){
  if(warm||navigator.connection?.saveData)return
  warm=true
  for(const f of ['3d/app.js?v=b572e8c8b1','3d/vendor/three/examples/jsm/loaders/GLTFLoader.js','3d/detail/boucle.webp?v=988fcb08ae','3d/detail/pile.webp?v=885d539b07','3d/detail/weave.webp?v=58b173dbfb','3d/detail/oak.webp?v=201585ecc9','3d/detail/plaster.webp?v=0f46f00751','3d/detail/travertine.webp?v=7461dc5b91','3d/room1-clock.webp?v=c112c93b7b','3d/room1-hands.webp?v=6fa6609456','3d/room1.glb?v=d6bdc94caa','3d/room1-lightmap.webp?v=0f0be75e15','3d/room1-curtain.webp?v=7c92a48425',small?'3d/room1-bake-2k.webp?v=e3a4b53128':'3d/room1-bake.webp?v=f6d26efd04',small?'3d/room1-decor-s.webp?v=0955a612a6':'3d/room1-decor.webp?v=916bdc7578'])fetch(f).then(r=>r.blob()).catch(()=>{})
  // On computers the room itself is made ready while the visitor stands here, so the walk is smooth.
  // Never during a walk: building it holds the camera up.
  const ahead=()=>{
   if(spare)return
   const walk=window.__hcEntrance
   if(open||wanted||!walk||walk.moving){setTimeout(ahead,200);return}
   spare=build('/3d',true)
  }
  if(!small&&!now)setTimeout(ahead,600)
 }
 function hide(home){
  if(!open)return
  if(open==='/3d')tried=null
  const old=panel;panel=null;open=null
  root.classList.remove('covered','entering');old.classList.add('leaving')
  const room=old.classList.contains('under')
  if(home)old.classList.add('home')
  if(room)window.__hcEntrance?.goOut(home,old.classList.contains('ready'))
  setTimeout(()=>put(old),calm?0:room?home?1100:750:260)
  title()
  if(back?.isConnected)back.focus({preventScroll:true})
  mark()
 }
 // Product, from the menu, the card or the address #product: the porcelain and ceramic tiles
 // float over the showroom (tiles.js). From the menu the camera first walks to its place.
 let tiles=null,making=null,wanted=false,from=null,trip=0,settled=0
 // "Try it in the room" on the tiles: they draw back, the camera flies from its place over the stairs to the door
 // and into the room, and on leaving it comes back to the same tile (tried: which one). The room shows that tile (choose in 3d/app.js).
 let tried=null,again=-1
 const lift=()=>{const n=tiles?.chosen??-1,tile=tiles?.tile;away();tried={n,tile}}
 const exit=()=>{if(tried&&open==='/3d')product(true);else byDoor(leave)}
 // Out of the room to the place it was entered from: always by the door, over the stairs (entrance.js, descend).
 function byDoor(shutting){const room=open==='/3d',walk=window.__hcEntrance,n=Math.round(walk?.place??0);shutting();if(room)walk?.goTo(n)}
 // The tiles are made ahead of time, while the camera stands (early), so they appear at once.
 const make=()=>making??=import('../home/tiles.js?v=b572e8c8b1').then(m=>m.default({onclose:()=>close()})).then(t=>tiles=t).catch(err=>{making=null;throw err})
 async function sizes(){
  if(wanted)return
  wanted=true;from=document.activeElement
  try{await make()}
  catch(err){console.warn('Tiles unavailable',err);wanted=false;root.classList.remove('toTiles');return}
  if(!wanted)return
  // The walk may still be on its last steps: going back must not bring back the scroll of this moment.
  if(location.hash!=='#product'){history.scrollRestoration='manual';history.pushState({hc:'sizes'},'','#product')}
  root.classList.remove('settling');root.classList.add('floating');root.classList.remove('toTiles');document.querySelector('main').inert=true
  tiles.show(again);again=-1;mark()
 }
 // Opened by a click: that step is undone. Opened by a shared address: only the address changes.
 let closing=false
 function close(){if(history.state?.hc==='sizes'){closing=true;history.back()}else{clear();away()}}
 function clear(){history.replaceState(null,'',location.href.split('#')[0])}
 function product(menu){
  const inside=open==='/3d',same=inside&&tried
  if(open)leave(false,same)
  if(same)again=same.n
  if(wanted){tiles?.back();return}
  const walk=window.__hcEntrance
  if(!menu||!walk||!inside&&!walk.going&&Math.abs(walk.place-1)<.1){sizes();return}
  // No title card on the way: the tiles themselves are the arrival.
  root.classList.add('toTiles');walk.goTo(1)
  const turn=++trip;let arrived=0
  const look=()=>{if(turn!==trip)return
   // The visitor took over on the way: stay with them.
   if(!walk.going&&Math.abs(walk.place-1)>.1){root.classList.remove('toTiles');return}
   // The tiles come while the camera glides the last bit to its place.
   if(!walk.going)arrived||=performance.now()
   if(walk.near||arrived&&performance.now()-arrived>(walk.flying?9000:4000))sizes();else setTimeout(look,60)}
  look()
 }
 function away(){
  if(!wanted)return
  wanted=false;root.classList.remove('floating')
  setTimeout(()=>{if(!wanted)history.scrollRestoration='auto'},500)
  if(!calm){root.classList.add('settling');clearTimeout(settled);settled=setTimeout(()=>root.classList.remove('settling'),1600)}
  document.querySelector('main').inert=false
  tiles?.hide();mark();if(from?.isConnected)from.focus({preventScroll:true})
 }
 // The browser's Back button closes the panel; the address keeps the section for sharing.
 function enter(href){
  if(open)history.replaceState({hc:href},'',location.href.split('#')[0]+hash(href))
  else history.pushState({hc:href},'',location.href.split('#')[0]+hash(href))
  show(href)
 }
 function leave(home,keep){
  // Pages opened inside the panel may have added steps of their own, so do not count them.
  if(wanted||keep)history.replaceState({hc:'sizes'},'','#product');else clear()
  hide(home)
 }
 addEventListener('popstate',()=>{
  const href=fromHash(),shutting=closing;closing=false
  // A visit to the room leaves its own step behind the tiles: closing them goes past it.
  if(shutting&&href==='/product/'){close();return}
  if(href==='/product/'){if(tried&&open==='/3d')product(true);else{hide();sizes()}}else if(stands(href)){hide();away();stand(href)}else if(href){if(href==='/3d'&&wanted&&!open)lift();show(href)}else{byDoor(hide);away()}
 })
 addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(open)exit();else if(wanted&&!tiles?.back())close()})
 addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  const a=e.target.closest?.('a[href]');if(!a)return
  const href=a.getAttribute('href'),menu=a.closest('#hcTop'),walk=window.__hcEntrance
  trip++
  if(menu&&clean(href)!=='/product'&&wanted){if(!open)clear();away()}
  if(href==='/'&&menu){e.preventDefault();if(open)leave();walk?walk.goTo(0):scrollTo({top:0,behavior:'smooth'});shut();return}
  const page=known[clean(href)];if(!page)return
  e.preventDefault();shut()
  if(page==='/product/'){product(menu);return}
  const n=places.findIndex(p=>p[1]===page)+1
  // "About us" and "Contact" are places in the showroom, not pages of their own.
  // From inside the 3D room the camera goes there straight from the door (entrance.js, descend), not by way of the crest.
  if(stands(page)){if(open)leave();stand(page);return}
  if(menu&&!open&&walk&&n)walk.goTo(n);else{if(page==='/3d'&&wanted&&!open)lift();enter(page)}
 },true)
 function stand(page){
  const n=places.findIndex(p=>p[1]===page)+1,walk=window.__hcEntrance
  if(walk)walk.goTo(n);else hero.parentElement.querySelectorAll('hc-place')[n-1]?.scrollIntoView({behavior:calm?'auto':'smooth',block:'center'})
 }
 const shut=()=>{const b=document.querySelector('#hcTop.expanded .hcMenu');if(b)b.click()}
 hero.addEventListener('hc:place',e=>{stop=e.detail;mark();if(stop&&places[stop-1][1]==='/3d')fetchRoom()})
 if(location.hash==='#360-Export')history.replaceState(null,'','#3d')      // the former panorama
 const early=setInterval(()=>{
  // Standing in the showroom, or in the open 3D room: a quiet moment either way.
  if(document.hidden||wanted||!window.__hcEntrance||__hcEntrance.moving||open&&!panel?.classList.contains('ready')){calmSince=0;return}
  calmSince||=performance.now();if(performance.now()-calmSince<1200)return
  make().catch(()=>{});if(open)return
  clearInterval(early);if(!small)fetchRoom()
 },200)
 let calmSince=0
 const first=fromHash()
 if(first==='/product/'){
  sizes()
  const wait=setInterval(()=>{if(window.__hcEntrance){clearInterval(wait);if(wanted)__hcEntrance.goTo(1)}},300)
  setTimeout(()=>clearInterval(wait),30000)
 }else if(stands(first)){
  // The address opens at the place itself (without WebGL: at its card); from there the address is the home page's again.
  const wait=setInterval(()=>{if(!window.__hcEntrance&&hero.classList.contains('entrance'))return;clearInterval(wait);stand(first);history.replaceState(null,'',HC_PATH+location.search)},200)
  setTimeout(()=>clearInterval(wait),30000)
 }else if(first)show(first)
}
