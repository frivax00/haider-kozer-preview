// The site as one page: on Home the menu walks the camera to a place in the showroom, and a
// section opens in a panel over it, without leaving the page. Each section is still an ordinary
// page of its own at its address; the panel shows that page in a frame (nav.js hides the menu
// inside it). Started by start.js; places: the order of the stops in entrance.js.
export default function onepage(hero,places){
 const root=document.documentElement,titles={'/download':'Downloads'}
 for(const [name,href] of places)titles[href]=name
 const clean=h=>h==='/'?h:h.replace(/\/$/,''),known=Object.fromEntries(Object.keys(titles).map(h=>[clean(h),h]))
 const hash=h=>'#'+clean(h).slice(1),fromHash=()=>Object.values(known).find(h=>hash(h)===location.hash)
 root.classList.add('onepage')
 let panel=null,open=null,back=null,stop=0
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 const title=document.title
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
  document.title='Haider Kozer | '+titles[href]
  mine.querySelector('button').focus({preventScroll:true})
  mark()
 }
 // One section in its panel. The 3D room can be built ahead of time, unseen (spare), and is kept
 // for the next visit on computers: moving a frame in the page would load it again.
 let spare=null
 const small=matchMedia('(max-width:780px),(pointer:coarse)').matches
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
  panel.setAttribute('role','dialog');panel.setAttribute('aria-label',titles[href])
  panel.innerHTML='<p role="status" lang="ar" dir="rtl">'+(room?'جارٍ فتح الصالة…':'جارٍ الفتح…')+'</p><button type="button" lang="ar" dir="rtl"><b aria-hidden="true">×</b> رجوع للمعرض</button>'
  const frame=document.createElement('iframe')
  frame.title=titles[href];frame.allow='fullscreen'
  frame.src=new URL(HC_PAGES[href]||HC_PAGES[href+'/'],document.baseURI).href
  frame.addEventListener('load',()=>{
   panel.classList.add(room?'loaded':'ready')
   try{
    const inside=frame.contentWindow
    inside.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!inside.document.fullscreenElement)leave()})
    // A link to Home inside the panel closes it.
    inside.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(a&&a.getAttribute('href')==='/'){e.preventDefault();e.stopImmediatePropagation();leave()}},true)
   }catch{}
  })
  // Loading the room holds the page up for a moment: the camera sets off first.
  if(room&&!hidden&&!calm&&window.__hcEntrance)setTimeout(()=>{if(panel.isConnected)panel.prepend(frame)},450)
  else panel.prepend(frame)
  panel.querySelector('button').onclick=()=>leave()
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
   // Even when the room is ready at once, the camera first walks up the stairs; until the room is ready it
   // goes on slowly along the gallery.
   if(!calm&&walk&&!walk.atTop){setTimeout(look,40);return}
   if(!inside?.firstFrameMs&&!inside?.failed&&performance.now()-start<20000){setTimeout(look,80);return}
   // Then quickly through the door at the end: it opens, white light fills the picture, and the room comes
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
 // Its files are fetched as soon as the camera stands at its place, so entering is quick.
 let warm=false
 function fetchRoom(){
  if(warm||navigator.connection?.saveData)return
  warm=true
  for(const f of ['3d/room1.glb?v=2985505364','3d/room1-lightmap.webp?v=d163c54183','3d/room1-curtain.webp?v=f17d978147',small?'3d/room1-bake-2k.webp?v=e3a4b53128':'3d/room1-bake.webp?v=f6d26efd04',small?'3d/room1-decor-s.webp?v=09b42be1e2':'3d/room1-decor.webp?v=cbe49c316d'])fetch(f).then(r=>r.blob()).catch(()=>{})
  // On computers the room itself is made ready while the visitor stands here, so the walk is smooth.
  // Never during a walk: building it holds the camera up.
  const ahead=()=>{
   if(spare||open||!stop||places[stop-1][1]!=='/3d'){warm=false;return}
   const walk=window.__hcEntrance
   if(walk&&(walk.going||Math.hypot(walk.now.x-walk.to.x,walk.now.z-walk.to.z,walk.now.yaw-walk.to.yaw)>.002)){setTimeout(ahead,200);return}
   spare=build('/3d',true)
  }
  if(!small)setTimeout(ahead,1200)
 }
 function hide(home){
  if(!open)return
  const old=panel;panel=null;open=null
  root.classList.remove('covered','entering');old.classList.add('leaving')
  const room=old.classList.contains('under')
  if(home)old.classList.add('home')
  if(room)window.__hcEntrance?.goOut(home,old.classList.contains('ready'))
  setTimeout(()=>put(old),calm?0:room?home?1100:750:260)
  document.title=title
  if(back?.isConnected)back.focus({preventScroll:true})
  mark()
 }
 // Product, from the menu, the card or the address #product: the porcelain and ceramic tiles
 // float over the showroom (tiles.js). From the menu the camera first walks to its place.
 let tiles=null,wanted=false,from=null,trip=0,settled=0
 async function sizes(){
  if(wanted)return
  wanted=true;from=document.activeElement
  try{tiles??=await import('../home/tiles.js?v=4991629254').then(m=>m.default({onclose:()=>close()}))}
  catch(err){console.warn('Tiles unavailable',err);wanted=false;return}
  if(!wanted)return
  if(location.hash!=='#product')history.pushState({hc:'sizes'},'','#product')
  root.classList.remove('settling');root.classList.add('floating');document.querySelector('main').inert=true
  tiles.show();mark()
 }
 // Opened by a click: that step is undone. Opened by a shared address: only the address changes.
 function close(){if(history.state?.hc==='sizes')history.back();else{clear();away()}}
 function clear(){history.replaceState(null,'',location.href.split('#')[0])}
 function product(menu){
  if(open)leave()
  if(wanted){tiles?.back();return}
  const walk=window.__hcEntrance
  if(!menu||!walk||Math.abs(walk.place-1)<.1){sizes();return}
  walk.goTo(1)
  const turn=++trip;let arrived=0
  const look=()=>{if(turn!==trip)return
   // The visitor took over on the way: stay with them.
   if(!walk.going&&Math.abs(walk.place-1)>.1)return
   // The camera follows the scroll with a delay: wait until it stands still, then a moment more.
   const {now,to}=walk,there=Math.abs(walk.place-1)<.03&&Math.hypot(now.x-to.x,now.z-to.z,now.yaw-to.yaw)<.03
   if(!walk.going)arrived||=performance.now()
   if(there||arrived&&performance.now()-arrived>2500)setTimeout(()=>{if(turn===trip)sizes()},calm?0:350);else setTimeout(look,60)}
  look()
 }
 function away(){
  if(!wanted)return
  wanted=false;root.classList.remove('floating')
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
 function leave(home){
  // Pages opened inside the panel may have added steps of their own, so do not count them.
  if(wanted)history.replaceState({hc:'sizes'},'','#product');else clear()
  hide(home)
 }
 addEventListener('popstate',()=>{const href=fromHash();if(href==='/product/'){hide();sizes()}else if(href)show(href);else{hide();away()}})
 addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(open)leave();else if(wanted&&!tiles?.back())close()})
 addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  const a=e.target.closest?.('a[href]');if(!a)return
  const href=a.getAttribute('href'),menu=a.closest('#hcTop'),walk=window.__hcEntrance
  trip++
  if(menu&&clean(href)!=='/product'&&wanted){if(!open)clear();away()}
  if(href==='/'&&menu){e.preventDefault();const inside=open==='/3d';if(open)leave(inside);if(inside&&walk){shut();return}walk?walk.goTo(0):scrollTo({top:0,behavior:'smooth'});shut();return}
  const page=known[clean(href)];if(!page)return
  e.preventDefault();shut()
  if(page==='/product/'){product(menu);return}
  const n=places.findIndex(p=>p[1]===page)+1
  if(menu&&!open&&walk&&n)walk.goTo(n);else enter(page)
 },true)
 const shut=()=>{const b=document.querySelector('#hcTop.expanded .hcMenu');if(b)b.click()}
 hero.addEventListener('hc:place',e=>{stop=e.detail;mark();if(stop&&places[stop-1][1]==='/3d')fetchRoom()})
 if(location.hash==='#360-Export')history.replaceState(null,'','#3d')      // the former panorama
 const first=fromHash()
 if(first==='/product/'){
  sizes()
  const wait=setInterval(()=>{if(window.__hcEntrance){clearInterval(wait);if(wanted)__hcEntrance.goTo(1)}},300)
  setTimeout(()=>clearInterval(wait),30000)
 }else if(first)show(first)
}
