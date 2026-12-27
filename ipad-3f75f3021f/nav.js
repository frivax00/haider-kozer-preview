// The menu's behaviour. Its markup is header.html, put into every page by build.mjs.
(()=>{
hcLang.dress()
const head=document.querySelector('#hcTop'),toggle=head.querySelector('.hcMenu')
// Opened inside the home page (home/onepage.js): that page's own menu stays on top.
const framed=(()=>{try{return parent!==window&&parent.document.documentElement.classList.contains('onepage')}catch{return false}})()
if(framed)document.documentElement.classList.add('framed')
// What the clock, the notch and the home line take (nav.css), measured; a section in a frame asks the page around it.
const edges=document.createElement('div');edges.className='edges';document.body.append(edges)
if(framed){
 const take=()=>{try{const e=parent.document.querySelector('.edges');if(!e)return;const s=parent.getComputedStyle(e);for(const [v,k] of [['--st','Top'],['--sr','Right'],['--sb','Bottom'],['--sl','Left']])document.documentElement.style.setProperty(v,s['padding'+k])}catch{}}
 take();addEventListener('resize',take);parent.document.addEventListener('fullscreenchange',()=>setTimeout(take,300))
}
if(document.body.matches('.home,.room3d'))document.documentElement.classList.add('touring')
if(document.body.matches('.home,.room3d'))document.addEventListener('contextmenu',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')e.preventDefault()})
function open(v){head.classList.toggle('expanded',v);toggle.setAttribute('aria-expanded',String(v));toggle.textContent=v?'×':'☰'}
head.querySelector('.hcGlobe').onclick=()=>hcLang.set(hcLang.now==='en'?'ar':'en')
// Full screen: the whole site without the bars of the browser (iPad, Android, the tables, computers). iPhone
// allows it for videos only, and some apps open links in a browser of their own that has none: there the button
// says how to get it. Opened from the Home Screen the site has no bars already, and the button goes.
const root=document.documentElement,full=head.querySelector('.hcFull'),apple=/iPhone|iPod|iPad/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
const filled=()=>document.fullscreenElement||document.webkitFullscreenElement,ask=root.requestFullscreen||root.webkitRequestFullscreen
const can=ask&&(document.fullscreenEnabled??document.webkitFullscreenEnabled)
// The browser of a table may already fill the screen and allow nothing more: no button.
const already=!can&&!apple&&innerWidth>=screen.width-1&&innerHeight>=screen.height-1
full.hidden=framed||already||navigator.standalone===true||matchMedia('(display-mode:standalone)').matches||matchMedia('(display-mode:fullscreen)').matches&&!filled()
function shown(){
 const on=!!filled()
 full.setAttribute('aria-pressed',String(on));hcLang.name(full,...(on?['الخروج من ملء الشاشة','Leave full screen']:['ملء الشاشة','Full screen']))
 // iPad puts its own round × over a corner.
 root.classList.toggle('appleFull',on&&apple)
}
for(const e of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,shown)
full.onclick=async()=>{
 if(filled()){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
 if(!can){how();return}
 try{await ask.call(root,{navigationUI:'hide'})}catch{how()}
}
let guide=null
function how(){
 if(!guide){
  const step=(icon,ar,en)=>'<li><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icon+'"/></svg><span'+hcLang.text(ar,en)+'</span></li>'
  guide=document.createElement('dialog');guide.className='hcHow';guide.setAttribute('aria-labelledby','hcHowTitle')
  guide.innerHTML='<h2 id="hcHowTitle"'+hcLang.text('ملء الشاشة','Full screen')+'</h2>'+(apple
   ?'<p'+hcLang.text('هذا الجهاز يفتح الموقع بملء الشاشة من أيقونة على الشاشة الرئيسية:','This device opens the site in full screen from an icon on the Home Screen:')+'</p><ol>'
    +step('M12 15V3m-4 4 4-4 4 4M7 11H5v10h14V11h-2','في متصفح Safari اضغط زر المشاركة. إذا ما ظاهر، اضغط ••• أولًا.','In Safari, tap the Share button. If you do not see it, tap ••• first.')
    +step('M4 4h16v16H4zM12 8v8M8 12h8','اختر «إضافة إلى الشاشة الرئيسية»، ثم «إضافة».','Choose “Add to Home Screen”, then “Add”.')
    +step('M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z','افتح Haider Kozer من الأيقونة الجديدة.','Open Haider Kozer from the new icon.')+'</ol>'
   :'<p'+hcLang.text('هذا المتصفح لا يسمح بملء الشاشة. افتح الموقع بمتصفح Chrome واضغط الزر نفسه.','This browser does not allow full screen. Open the site in Chrome and press the same button.')+'</p>')
   +'<button type="button"'+hcLang.text('تمام','OK')+'</button>'
  guide.querySelector('button').onclick=()=>guide.close()
  guide.addEventListener('click',e=>{if(e.target===guide)guide.close()})
  guide.addEventListener('keydown',e=>e.stopPropagation())      // Escape closes the guide only, not the section behind it
  document.body.append(guide)
 }
 guide.showModal()
}
toggle.onclick=()=>open(!head.classList.contains('expanded'))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&head.classList.contains('expanded')){open(false);toggle.focus()}})
document.addEventListener('click',e=>{if(!head.contains(e.target))open(false)})
})()
