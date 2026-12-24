// The site as one page: on Home the menu walks the camera to a place in the showroom, and a
// section opens in a panel over it, without leaving the page. Each section is still an ordinary
// page of its own at its address; the panel shows that page in a frame (nav.js hides the menu
// inside it). Started by layout.js; places: the order of the stops in entrance.js.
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
  // /3d belongs to VR 360° in the menu.
  const at=clean(open||(stop?places[stop-1][1]:'/')),now=at==='/3d'?'/360-Export':at
  document.querySelectorAll('#hcLinks a').forEach(a=>{if(clean(a.getAttribute('href'))===now)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})
 }
 function show(href){
  if(open===href)return
  if(!open)back=document.activeElement
  panel?.remove();open=href
  panel=document.createElement('section')
  panel.className='onePanel'
  panel.setAttribute('role','dialog');panel.setAttribute('aria-label',titles[href])
  panel.innerHTML='<p role="status" lang="ar" dir="rtl">جارٍ الفتح…</p><button type="button" lang="ar" dir="rtl"><b aria-hidden="true">×</b> رجوع للمعرض</button>'
  const frame=document.createElement('iframe')
  frame.title=titles[href];frame.allow='fullscreen'
  frame.src=new URL(HC_PAGES[href]||HC_PAGES[href+'/'],document.baseURI).href
  frame.addEventListener('load',()=>{
   panel?.classList.add('ready')
   try{
    const inside=frame.contentWindow
    inside.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!inside.document.fullscreenElement)leave()})
    // A link to Home inside the panel closes it.
    inside.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(a&&a.getAttribute('href')==='/'){e.preventDefault();e.stopImmediatePropagation();leave()}},true)
   }catch{}
  })
  panel.prepend(frame)
  panel.querySelector('button').onclick=leave
  document.body.append(panel)
  root.classList.add('covered')
  document.title='Haider Kozer | '+titles[href]
  panel.querySelector('button').focus({preventScroll:true})
  mark()
 }
 function hide(){
  if(!open)return
  const old=panel;panel=null;open=null
  root.classList.remove('covered');old.classList.add('leaving')
  setTimeout(()=>old.remove(),calm?0:260)
  document.title=title
  if(back?.isConnected)back.focus({preventScroll:true})
  mark()
 }
 // "شوف المقاسات": the porcelain and ceramic tiles float over the showroom (tiles.js). If they
 // cannot be shown, the Product page opens in the panel as before.
 let tiles=null,wanted=false,from=null
 async function sizes(){
  if(wanted)return
  wanted=true;from=document.activeElement
  try{tiles??=await import('../home/tiles.js?v=a965809761').then(m=>m.default({onclose:()=>history.state?.hc==='sizes'?history.back():away()}))}
  catch(err){console.warn('Tiles unavailable, opening the Product page',err);wanted=false;enter(known['/product']);return}
  if(!wanted)return
  history.pushState({hc:'sizes'},'',HC_PATH+location.search)
  root.classList.add('floating');document.querySelector('main').inert=true
  tiles.show()
 }
 function away(){
  if(!wanted)return
  wanted=false;root.classList.remove('floating');document.querySelector('main').inert=false
  tiles?.hide();if(from?.isConnected)from.focus({preventScroll:true})
 }
 // The browser's Back button closes the panel; the address keeps the section for sharing.
 function enter(href){
  if(open)history.replaceState({hc:href},'',location.href.split('#')[0]+hash(href))
  else history.pushState({hc:href},'',location.href.split('#')[0]+hash(href))
  show(href)
 }
 function leave(){
  // Pages opened inside the panel may have added steps of their own, so do not count them.
  history.replaceState(null,'',location.href.split('#')[0]);hide()
 }
 addEventListener('popstate',()=>{const href=fromHash();if(href)show(href);else{hide();if(history.state?.hc!=='sizes')away()}})
 addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(open)leave();else if(wanted&&!tiles?.back())history.state?.hc==='sizes'?history.back():away()})
 addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  const a=e.target.closest?.('a[href]');if(!a)return
  const href=a.getAttribute('href'),menu=a.closest('#hcTop'),walk=window.__hcEntrance
  if(menu)away()
  if(href==='/'&&menu){e.preventDefault();if(open)leave();walk?walk.goTo(0):scrollTo({top:0,behavior:'smooth'});shut();return}
  const page=known[clean(href)];if(!page)return
  e.preventDefault();shut()
  if(page==='/product/'&&walk&&a.closest('.hero')){sizes();return}
  const n=places.findIndex(p=>p[1]===page)+1
  if(menu&&!open&&walk&&n)walk.goTo(n);else enter(page)
 },true)
 const shut=()=>{const b=document.querySelector('#hcTop.expanded .hcMenu');if(b)b.click()}
 hero.addEventListener('hc:place',e=>{stop=e.detail;mark()})
 const first=fromHash()
 if(first)show(first)
}
