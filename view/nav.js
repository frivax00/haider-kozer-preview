// The menu's behaviour. Its markup is header.html, put into every page by build.mjs.
(()=>{
hcLang.dress()
const head=document.querySelector('#hcTop'),toggle=head.querySelector('.hcMenu')
// Opened inside the home page (home/onepage.js): that page's own menu stays on top.
const framed=(()=>{try{return parent!==window&&parent.document.documentElement.classList.contains('onepage')}catch{return false}})()
if(framed)document.documentElement.classList.add('framed')
if(document.body.matches('.home,.room3d'))document.addEventListener('contextmenu',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')e.preventDefault()})
function open(v){head.classList.toggle('expanded',v);toggle.setAttribute('aria-expanded',String(v));toggle.textContent=v?'×':'☰'}
head.querySelector('.hcGlobe').onclick=()=>hcLang.set(hcLang.now==='en'?'ar':'en')
toggle.onclick=()=>open(!head.classList.contains('expanded'))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&head.classList.contains('expanded')){open(false);toggle.focus()}})
document.addEventListener('click',e=>{if(!head.contains(e.target))open(false)})
})()
